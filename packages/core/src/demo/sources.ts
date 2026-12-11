import { formatDate, fromJdn } from "../dates";
import type { Calendar } from "../dates";
import type {
  CitationSourceKind,
  SourceType,
  TranscriptionStatus,
} from "../schema";
import type { DemoBuilder } from "./kit/builder";
import { ageAt, exactDay, yearOfJdn } from "./kit/dates";
import type { Rng } from "./kit/prng";
import { latinise } from "./large/names";
import { placeLabelOf } from "./large/places";
import { findVillage, usesJulian } from "./large/villages";
import type { DemoCatalog, PersonInfo, VitalKind, VitalRecord } from "./model";

/*
 * Evidence for the register entries of a demo tree: one repository per
 * parish or registry office, sources split the way archives hold them
 * (church books by rite and period, civil registers from 1876, in the
 * Rhineland from 1798), and a citation with page and entry number for a
 * realistic share of the entries. Some citations carry a transcription.
 */

export interface CitedRecord {
  citationId: string;
  sourceId: string;
  sourceTitle: string;
  sourceType: SourceType;
  page: string;
  record: VitalRecord;
  transcription: string | null;
}

export interface SourcingContext {
  builder: DemoBuilder;
  rng: Rng;
  catalog: DemoCatalog;
}

interface Shelf {
  repositories: Map<string, string>;
  sources: Map<string, { id: string; title: string; type: SourceType }>;
  /** Running entry number per source and year. */
  entries: Map<string, number>;
}

const CIVIL_FROM = 1876;
const RHENISH_CIVIL_FROM = 1798;
const CHURCH_BLOCK_YEARS = 60;
const CHURCH_START = 1640;
const CIVIL_BLOCK_YEARS = 25;

const RITES: Record<
  VitalKind,
  { church: string; civil: string; code: string }
> = {
  birth: { church: "Taufen", civil: "Geburtsregister", code: "Tf" },
  census: { church: "", civil: "", code: "" },
  death: { church: "Bestattungen", civil: "Sterberegister", code: "Bg" },
  marriage: { church: "Trauungen", civil: "Heiratsregister", code: "Tr" },
  passage: { church: "", civil: "", code: "" },
};

const ENGLISH_RITES: Record<VitalKind, string> = {
  birth: "Baptisms",
  census: "",
  death: "Burials",
  marriage: "Marriages",
  passage: "",
};

const PORTUGUESE_RITES: Record<VitalKind, string> = {
  birth: "Registro de batismos",
  census: "",
  death: "Registro de óbitos",
  marriage: "Registro de casamentos",
  passage: "",
};

const isCivil = (record: VitalRecord, year: number): boolean => {
  if (record.culture !== "de") {
    return false;
  }
  const from = record.home === "rebenheim" ? RHENISH_CIVIL_FROM : CIVIL_FROM;
  return year >= from;
};

const repositoryOf = (
  context: SourcingContext,
  shelf: Shelf,
  name: string,
  address?: string
): string => {
  let id = shelf.repositories.get(name);
  if (id === undefined) {
    id = context.builder.addRepository({ address, name });
    shelf.repositories.set(name, id);
  }
  return id;
};

interface SourceSpec {
  key: string;
  title: string;
  abbreviation?: string;
  type: SourceType;
  repository: string;
  address?: string;
}

const churchSpec = (record: VitalRecord, year: number): SourceSpec => {
  const place = placeLabelOf(record.home);
  const village = findVillage(record.home);
  const from =
    CHURCH_START +
    Math.floor((year - CHURCH_START) / CHURCH_BLOCK_YEARS) * CHURCH_BLOCK_YEARS;
  const to = from + CHURCH_BLOCK_YEARS - 1;
  const rite = RITES[record.kind];
  return {
    abbreviation: `KB ${place} ${rite.code} ${from}`,
    address: `Pfarrhaus, ${place}`,
    key: `church:${record.home}:${record.kind}:${from}`,
    repository:
      village && village.key === record.home
        ? village.archive
        : `Kirchenbuchamt ${place}`,
    title: `Kirchenbuch ${place}, ${rite.church} ${from}–${to}`,
    type: "church_book",
  };
};

const civilSpec = (record: VitalRecord, year: number): SourceSpec => {
  const place = placeLabelOf(record.home);
  const isFrench = year < CIVIL_FROM;
  const from = isFrench
    ? RHENISH_CIVIL_FROM
    : CIVIL_FROM +
      Math.floor((year - CIVIL_FROM) / CIVIL_BLOCK_YEARS) * CIVIL_BLOCK_YEARS;
  const to = isFrench ? CIVIL_FROM - 1 : from + CIVIL_BLOCK_YEARS - 1;
  const office = isFrench ? "Zivilstandsregister" : "Standesamt";
  return {
    abbreviation: `StA ${place} ${RITES[record.kind].code} ${from}`,
    key: `civil:${record.home}:${record.kind}:${from}`,
    repository: isFrench ? `Landeshauptarchiv Koblenz` : `Standesamt ${place}`,
    title: `${office} ${place}, ${RITES[record.kind].civil} ${from}–${to}`,
    type: "civil_register",
  };
};

const overseasSpec = (record: VitalRecord, year: number): SourceSpec => {
  const place = placeLabelOf(record.home);
  const village = findVillage(record.home);
  const from = Math.floor(year / 50) * 50;
  const title =
    record.culture === "us"
      ? `${place}, church records: ${ENGLISH_RITES[record.kind]} ${from}–${from + 49}`
      : `${PORTUGUESE_RITES[record.kind]}, ${place}, ${from}–${from + 49}`;
  return {
    key: `overseas:${record.home}:${record.kind}:${from}`,
    repository: village?.archive ?? `${place} County Records`,
    title,
    type: "church_book",
  };
};

const specialSpec = (record: VitalRecord, year: number): SourceSpec => {
  if (record.kind === "census") {
    const decade = Math.floor(year / 10) * 10;
    return {
      key: `census:${decade}`,
      repository: "National Archives and Records Administration",
      title: `${decade} United States Federal Census, Wisconsin`,
      type: "census",
    };
  }
  const port = placeLabelOf(record.home);
  return {
    key: `passage:${record.home}:${year}`,
    repository:
      record.home === "hamburg"
        ? "Staatsarchiv Hamburg"
        : "Staatsarchiv Bremen",
    title: `${port}er Passagierlisten ${year}`,
    type: "other",
  };
};

const specOf = (record: VitalRecord): SourceSpec => {
  const year = yearOfJdn(record.jdn);
  if (record.kind === "census" || record.kind === "passage") {
    return specialSpec(record, year);
  }
  if (record.culture !== "de") {
    return overseasSpec(record, year);
  }
  return isCivil(record, year)
    ? civilSpec(record, year)
    : churchSpec(record, year);
};

const sourceOf = (
  context: SourcingContext,
  shelf: Shelf,
  spec: SourceSpec
): { id: string; title: string; type: SourceType } => {
  let source = shelf.sources.get(spec.key);
  if (!source) {
    const id = context.builder.addSource({
      abbreviation: spec.abbreviation,
      callNumber:
        spec.type === "church_book" ? `KB ${shelf.sources.size + 1}` : null,
      repositoryId: repositoryOf(context, shelf, spec.repository, spec.address),
      title: spec.title,
      type: spec.type,
    });
    source = { id, title: spec.title, type: spec.type };
    shelf.sources.set(spec.key, source);
  }
  return source;
};

const ENTRIES_PER_PAGE = 6;

const pageOf = (
  context: SourcingContext,
  shelf: Shelf,
  spec: SourceSpec,
  record: VitalRecord
): string => {
  const year = yearOfJdn(record.jdn);
  const counterKey = `${spec.key}:${year}`;
  const entry = (shelf.entries.get(counterKey) ?? 0) + context.rng.int(1, 4);
  shelf.entries.set(counterKey, entry);
  if (record.kind === "census") {
    const sheet = context.rng.int(1, 40);
    return `ED ${context.rng.int(1, 30)}, sheet ${sheet}${context.rng.chance(0.5) ? "A" : "B"}, line ${context.rng.int(1, 50)}`;
  }
  if (record.kind === "passage") {
    return `Zwischendeck, Nr. ${entry}`;
  }
  if (spec.type === "civil_register") {
    return `Nr. ${entry}/${year}`;
  }
  const page =
    (year % CHURCH_BLOCK_YEARS) * ENTRIES_PER_PAGE +
    Math.ceil(entry / ENTRIES_PER_PAGE);
  return `S. ${page}, Nr. ${entry}`;
};

// --- Transcriptions --------------------------------------------------------------

const LATIN_MONTHS = [
  "Januarii",
  "Februarii",
  "Martii",
  "Aprilis",
  "Maii",
  "Junii",
  "Julii",
  "Augusti",
  "Septembris",
  "Octobris",
  "Novembris",
  "Decembris",
] as const;

const LATIN_UNTIL = 1800;
const OLD_GERMAN_UNTIL = 1800;

/** The calendar the register of that place used on that day. */
const calendarOf = (home: string, jdn: number): Calendar => {
  const village = findVillage(home);
  return village && usesJulian(village, jdn) ? "JULIAN" : "GREGORIAN";
};

const CALENDAR_NOTE = " (jul.)";

/** The day as the register wrote it (Julian before the switch of 1700). */
const entryDay = (record: VitalRecord): string =>
  formatDate(
    exactDay(record.jdn, calendarOf(record.home, record.jdn)),
    "de"
  ).replace(CALENDAR_NOTE, "");

const german = (jdn: number): string => formatDate(exactDay(jdn), "de");
const english = (jdn: number): string => formatDate(exactDay(jdn), "en");

const latinDate = (jdn: number): string => {
  const { day, month, year } = fromJdn(jdn);
  return `Die ${day}. ${LATIN_MONTHS[(month ?? 1) - 1]} ${year}`;
};

interface Cast {
  record: VitalRecord;
  subject: PersonInfo;
  partner?: PersonInfo;
  father?: PersonInfo;
  mother?: PersonInfo;
}

const trade = (person: PersonInfo | undefined, fallback: string): string =>
  person?.occupation ?? fallback;

interface Gender {
  latin: string;
  romance: string;
  child: string;
  oldChild: string;
  english: string;
  civil: string;
}

const MALE: Gender = {
  child: "ein Sohn",
  civil: "männlichen",
  english: "son",
  latin: "us",
  oldChild: "Söhnlein",
  romance: "o",
};

const FEMALE: Gender = {
  child: "eine Tochter",
  civil: "weiblichen",
  english: "daughter",
  latin: "a",
  oldChild: "Töchterlein",
  romance: "a",
};

const genderOf = (person: PersonInfo): Gender =>
  person.sex === "M" ? MALE : FEMALE;

const nameOf = (person: PersonInfo | undefined): string =>
  person?.label ?? "N. N.";

const isLatinEntry = (record: VitalRecord): boolean =>
  findVillage(record.home)?.confession === "catholic" &&
  yearOfJdn(record.jdn) < LATIN_UNTIL;

const foreignBirthText = (cast: Cast): string => {
  const { father, mother, record, subject } = cast;
  const gender = genderOf(subject);
  if (record.culture === "us") {
    return `Baptized: ${subject.given}, ${gender.english} of ${nameOf(father)} and ${nameOf(mother)}, born ${english(record.jdn)}.`;
  }
  const end = gender.romance;
  return `Foi batizad${end} ${subject.given}, filh${end} legítim${end} de ${nameOf(father)} e de ${nameOf(mother)}, nascid${end} em ${german(record.jdn)}.`;
};

const latinBirthText = (cast: Cast): string => {
  const { father, mother, record, subject } = cast;
  const end = genderOf(subject).latin;
  const parents = `${latinise(father?.given ?? "N.")} ${father?.surname ?? ""} et ${latinise(mother?.given ?? "N.")}`;
  return `${latinDate(record.jdn)} baptizat${end} est ${latinise(subject.given)}, fili${end} legitim${end} ${parents} conjugum.`;
};

const civilBirthText = (cast: Cast): string => {
  const { father, mother, record, subject } = cast;
  if (!father) {
    return `Es wurde angezeigt, daß am ${german(record.jdn)} in ${placeLabelOf(record.home)} ein Kind ${genderOf(subject).civil} Geschlechts geboren worden sei, welches den Vornamen ${subject.given} erhalten habe.`;
  }
  return `Vor dem unterzeichneten Standesbeamten erschien heute der ${trade(father, "Einwohner")} ${nameOf(father)}, wohnhaft in ${placeLabelOf(record.home)}, und zeigte an, daß von der ${nameOf(mother)}, seiner Ehefrau, am ${german(record.jdn)} ein Kind ${genderOf(subject).civil} Geschlechts geboren worden sei, welches den Vornamen ${subject.given} erhalten habe.`;
};

const FRENCH_UNTIL = 1814;
const REPUBLICAN_UNTIL = 1806;

/** Civil registers of the Rhineland under French rule were kept in French. */
const isFrenchPeriod = (record: VitalRecord): boolean => {
  const year = yearOfJdn(record.jdn);
  return (
    record.home === "rebenheim" &&
    year >= RHENISH_CIVIL_FROM &&
    year < FRENCH_UNTIL
  );
};

const frenchBirthText = (cast: Cast): string => {
  const { father, mother, record, subject } = cast;
  const calendar =
    yearOfJdn(record.jdn) < REPUBLICAN_UNTIL
      ? "FRENCH_REPUBLICAN"
      : "GREGORIAN";
  const day = formatDate(exactDay(record.jdn, calendar), "de");
  const sex = subject.sex === "M" ? "masculin" : "féminin";
  return `Le ${day}, par devant nous, maire de Rebenheim, est comparu ${nameOf(father)}, lequel nous a déclaré que ${nameOf(mother)}, son épouse, est accouchée d'un enfant du sexe ${sex}, auquel il a donné le prénom de ${subject.given}.`;
};

const churchBirthText = (cast: Cast): string => {
  const { father, mother, record, subject } = cast;
  const gender = genderOf(subject);
  if (!father) {
    return `d. ${entryDay(record)} ist ein ${gender.oldChild} gebohren und getaufft worden, Nahmens ${subject.given}.`;
  }
  if (yearOfJdn(record.jdn) < OLD_GERMAN_UNTIL) {
    return `d. ${entryDay(record)} ist ${nameOf(father)}, ${trade(father, "Einwohner")} allhier, und seinem Eheweibe ${mother?.given ?? "N."} ein ${gender.oldChild} gebohren und getaufft worden, Nahmens ${subject.given}.`;
  }
  return `Am ${german(record.jdn)} wurde dem ${trade(father, "Einwohner")} ${nameOf(father)} von seiner Ehefrau ${nameOf(mother)} ${gender.child} geboren und erhielt in der heiligen Taufe den Namen ${subject.given}.`;
};

const birthText = (cast: Cast): string => {
  const { record } = cast;
  if (record.culture !== "de") {
    return foreignBirthText(cast);
  }
  if (isFrenchPeriod(record)) {
    return frenchBirthText(cast);
  }
  if (isCivil(record, yearOfJdn(record.jdn))) {
    return civilBirthText(cast);
  }
  return isLatinEntry(record) ? latinBirthText(cast) : churchBirthText(cast);
};

const marriageText = (cast: Cast): string => {
  const { partner, record, subject } = cast;
  const bride = nameOf(partner);
  if (record.culture === "us") {
    return `Married ${english(record.jdn)}: ${subject.label} and ${bride}, both of this parish.`;
  }
  if (record.culture === "br") {
    return `Receberam-se em matrimônio ${subject.label} e ${bride}, em ${german(record.jdn)}.`;
  }
  if (isCivil(record, yearOfJdn(record.jdn))) {
    return `Vor dem unterzeichneten Standesbeamten erschienen heute zum Zwecke der Eheschließung der ${trade(subject, "Einwohner")} ${subject.label} und die ${bride}.`;
  }
  if (isLatinEntry(record)) {
    return `${latinDate(record.jdn)} matrimonium contraxerunt honestus juvenis ${latinise(subject.given)} ${subject.surname} et pudica virgo ${latinise(partner?.given ?? "N.")} ${partner?.surname ?? ""}.`;
  }
  return `Den ${entryDay(record)} sind der ${trade(subject, "Junggeselle")} ${subject.label} und Jungfer ${bride} nach dreymaligem Aufgebot copuliret worden.`;
};

const ageText = (cast: Cast, text: (age: number) => string): string => {
  const { record, subject } = cast;
  return subject.birth === null ? "" : text(ageAt(subject.birth, record.jdn));
};

const deathText = (cast: Cast): string => {
  const { record, subject } = cast;
  if (record.culture === "us") {
    return `Died ${english(record.jdn)}: ${subject.label}${ageText(cast, (age) => `, aged ${age} years`)}.`;
  }
  if (record.culture === "br") {
    return `Faleceu em ${german(record.jdn)} ${subject.label}${ageText(cast, (age) => `, com ${age} anos de idade`)}.`;
  }
  if (isCivil(record, yearOfJdn(record.jdn))) {
    return `Es wurde angezeigt, daß ${subject.label}${ageText(cast, (age) => `, ${age} Jahre alt`)}, wohnhaft in ${placeLabelOf(record.home)}, am ${german(record.jdn)} verstorben sei.`;
  }
  return `Den ${entryDay(record)} starb ${subject.label}${ageText(cast, (age) => `, alt ${age} Jahr`)}, und ward christlich zur Erden bestattet.`;
};

const TEXTS: Partial<Record<VitalKind, (cast: Cast) => string>> = {
  birth: birthText,
  death: deathText,
  marriage: marriageText,
};

/** The register entry as a transcriber would have typed it. */
export const transcribe = (
  catalog: DemoCatalog,
  record: VitalRecord
): string | null => {
  const [subjectId = "", partnerId = ""] = record.personIds;
  const subject = catalog.persons.get(subjectId);
  const text = TEXTS[record.kind];
  if (!subject || !text) {
    return null;
  }
  return text({
    father: catalog.persons.get(record.fatherId ?? ""),
    mother: catalog.persons.get(record.motherId ?? ""),
    partner: catalog.persons.get(partnerId),
    record,
    subject,
  });
};

// --- Coverage --------------------------------------------------------------------

const COVERAGE: readonly (readonly [number, number])[] = [
  [1900, 0.69],
  [1950, 0.5],
];
const MODERN_COVERAGE = 0.22;
const SPECIAL_COVERAGE = 0.85;
const TRANSCRIPTION_CHANCE = 0.14;
const STATUSES: readonly TranscriptionStatus[] = [
  "manual",
  "manual",
  "verified",
  "ai_draft",
];

const coverageOf = (record: VitalRecord): number => {
  if (record.kind === "census" || record.kind === "passage") {
    return SPECIAL_COVERAGE;
  }
  const year = yearOfJdn(record.jdn);
  for (const [until, share] of COVERAGE) {
    if (year < until) {
      return share;
    }
  }
  return MODERN_COVERAGE;
};

/** Civil registers were read in the original, church books mostly too. */
const sourceKindOf = (rng: Rng, type: SourceType): CitationSourceKind => {
  if (type === "civil_register") {
    return "original";
  }
  return rng.chance(0.8) ? "original" : "derivative";
};

const citeRecord = (
  context: SourcingContext,
  shelf: Shelf,
  record: VitalRecord,
  withText: boolean
): CitedRecord => {
  const { builder, catalog, rng } = context;
  const spec = specOf(record);
  const source = sourceOf(context, shelf, spec);
  const page = pageOf(context, shelf, spec, record);
  const transcription = withText ? transcribe(catalog, record) : null;
  const citationId = builder.addCitation({
    date: exactDay(record.jdn, calendarOf(record.home, record.jdn)),
    page,
    sourceId: source.id,
    sourceKind: sourceKindOf(rng, source.type),
    targets: record.eventIds.map((id) => ({ id, kind: "event" })),
    transcription,
    transcriptionStatus: transcription === null ? "manual" : rng.pick(STATUSES),
  });
  return {
    citationId,
    page,
    record,
    sourceId: source.id,
    sourceTitle: source.title,
    sourceType: source.type,
    transcription,
  };
};

/**
 * Cites a realistic share of the catalogue's register entries. `always`
 * forces a citation with a transcription (used for showcase persons).
 */
export const citeRecords = (
  context: SourcingContext,
  always: (record: VitalRecord) => boolean = () => false
): CitedRecord[] => {
  const shelf: Shelf = {
    entries: new Map(),
    repositories: new Map(),
    sources: new Map(),
  };
  const cited: CitedRecord[] = [];
  const records = context.catalog.records.toSorted((a, b) => a.jdn - b.jdn);
  for (const record of records) {
    const forced = always(record);
    if (forced || context.rng.chance(coverageOf(record))) {
      const withText = forced || context.rng.chance(TRANSCRIPTION_CHANCE);
      cited.push(citeRecord(context, shelf, record, withText));
    }
  }
  return cited;
};
