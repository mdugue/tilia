import type { EventType } from "../../schema";
import type { GedcomNode } from "../syntax/index.ts";
import { foldLabel } from "./extensions.ts";

type BuiltInType = Exclude<EventType, "custom">;

/** Individual events and attributes; unlisted standard tags are `custom`. */
const INDIVIDUAL_TAGS: ReadonlyMap<string, EventType> = new Map<
  string,
  EventType
>([
  ["BIRT", "birth"],
  ["CHR", "baptism"],
  ["BAPM", "baptism"],
  ["CONF", "confirmation"],
  ["DEAT", "death"],
  ["BURI", "burial"],
  ["CREM", "cremation"],
  ["OCCU", "occupation"],
  ["RESI", "residence"],
  ["RELI", "religion"],
  ["EDUC", "education"],
  ["EMIG", "emigration"],
  ["IMMI", "immigration"],
  ["NATU", "naturalization"],
  ["CENS", "census"],
  ["WILL", "will"],
  ["PROB", "probate"],
  ["ADOP", "adoption"],
  ["TITL", "title"],
  ["NATI", "nationality"],
  ["_MILT", "military"],
  ["_MILI", "military"],
  ["BARM", "bar_mitzvah"],
  ["BASM", "bat_mitzvah"],
  ["BLES", "blessing"],
  ["CHRA", "custom"],
  ["FCOM", "first_communion"],
  ["GRAD", "graduation"],
  ["ORDN", "ordination"],
  ["RETI", "retirement"],
  ["CAST", "custom"],
  ["DSCR", "custom"],
  ["IDNO", "custom"],
  ["NCHI", "custom"],
  ["NMR", "custom"],
  ["PROP", "custom"],
  ["SSN", "custom"],
  ["EVEN", "custom"],
  ["FACT", "custom"],
  ["_ATTR", "custom"],
]);

const FAMILY_TAGS: ReadonlyMap<string, EventType> = new Map<string, EventType>([
  ["MARR", "marriage"],
  ["MARB", "marriage_banns"],
  ["ENGA", "engagement"],
  ["DIV", "divorce"],
  ["CENS", "census"],
  ["RESI", "residence"],
  ["ANUL", "annulment"],
  ["MARC", "custom"],
  ["MARL", "custom"],
  ["MARS", "custom"],
  ["DIVF", "custom"],
  // Legacy's separation; other programs write `EVEN` with TYPE.
  ["_SEPR", "separation"],
  ["EVEN", "custom"],
  ["FACT", "custom"],
  ["_ATTR", "custom"],
]);

/** Tags whose meaning comes from their TYPE substructure. */
const GENERIC_TAGS: ReadonlySet<string> = new Set(["EVEN", "FACT", "_ATTR"]);

/** Events (not attributes): a bare occurrence is written as `TAG Y`. */
const OCCURRENCE_TAGS: ReadonlySet<string> = new Set([
  "BIRT",
  "CHR",
  "BAPM",
  "CONF",
  "DEAT",
  "BURI",
  "CREM",
  "EMIG",
  "IMMI",
  "NATU",
  "CENS",
  "WILL",
  "PROB",
  "ADOP",
  "BARM",
  "BASM",
  "BLES",
  "CHRA",
  "FCOM",
  "GRAD",
  "ORDN",
  "RETI",
  "MARR",
  "MARB",
  "ENGA",
  "DIV",
  "ANUL",
  "MARC",
  "MARL",
  "MARS",
  "DIVF",
]);

const DEFAULT_INDIVIDUAL_TAG: Readonly<Record<EventType, string>> = {
  adoption: "ADOP",
  annulment: "EVEN",
  baptism: "CHR",
  bar_mitzvah: "BARM",
  bat_mitzvah: "BASM",
  birth: "BIRT",
  blessing: "BLES",
  burial: "BURI",
  census: "CENS",
  circumcision: "EVEN",
  confirmation: "CONF",
  cremation: "CREM",
  custom: "EVEN",
  death: "DEAT",
  divorce: "EVEN",
  education: "EDUC",
  emigration: "EMIG",
  engagement: "EVEN",
  first_communion: "FCOM",
  gender_change: "EVEN",
  graduation: "GRAD",
  immigration: "IMMI",
  marriage: "EVEN",
  marriage_banns: "EVEN",
  military: "_MILT",
  naming: "EVEN",
  nationality: "NATI",
  naturalization: "NATU",
  occupation: "OCCU",
  ordination: "ORDN",
  partnership: "EVEN",
  probate: "PROB",
  religion: "RELI",
  residence: "RESI",
  retirement: "RETI",
  separation: "EVEN",
  title: "TITL",
  will: "WILL",
};

const DEFAULT_FAMILY_TAG: Readonly<Partial<Record<EventType, string>>> = {
  annulment: "ANUL",
  census: "CENS",
  divorce: "DIV",
  engagement: "ENGA",
  marriage: "MARR",
  marriage_banns: "MARB",
  residence: "RESI",
};

/** TYPE labels of `EVEN`/`FACT`; the first one is written on export. */
const TYPE_LABELS: Readonly<Record<BuiltInType, readonly string[]>> = {
  adoption: ["Adoption"],
  annulment: ["Annulment", "Annullierung", "Nichtigerklärung"],
  baptism: ["Baptism", "Taufe", "Christening"],
  bar_mitzvah: ["Bar Mitzvah", "Bar Mizwa"],
  bat_mitzvah: ["Bat Mitzvah", "Bas Mitzvah", "Bat Mizwa"],
  birth: ["Birth", "Geburt"],
  blessing: ["Blessing", "Segnung"],
  burial: ["Burial", "Beerdigung", "Begräbnis", "Bestattung"],
  census: ["Census", "Volkszählung"],
  circumcision: ["Circumcision", "Brit Milah", "Beschneidung"],
  confirmation: ["Confirmation", "Konfirmation", "Firmung"],
  cremation: ["Cremation", "Einäscherung", "Feuerbestattung"],
  death: ["Death", "Tod"],
  divorce: ["Divorce", "Scheidung"],
  education: ["Education", "Ausbildung"],
  emigration: ["Emigration", "Auswanderung"],
  engagement: ["Engagement", "Verlobung"],
  first_communion: ["First Communion", "Erstkommunion", "Kommunion"],
  gender_change: [
    "Gender Change",
    "Change of Gender",
    "Änderung des Geschlechtseintrags",
    "Geschlechtsänderung",
  ],
  graduation: ["Graduation", "Abschluss", "Schulabschluss"],
  immigration: ["Immigration", "Einwanderung"],
  marriage: ["Marriage", "Heirat", "Eheschließung", "Hochzeit"],
  marriage_banns: ["Marriage Banns", "Aufgebot"],
  military: [
    "Military Service",
    "Military",
    "Militärdienst",
    "Militär",
    "Wehrdienst",
  ],
  naming: ["Naming", "Naming Ceremony", "Namensgebung"],
  nationality: ["Nationality", "Nationalität", "Staatsangehörigkeit"],
  naturalization: ["Naturalization", "Einbürgerung"],
  occupation: ["Occupation", "Beruf"],
  ordination: ["Ordination", "Weihe", "Priesterweihe"],
  partnership: ["Partnership", "Beginn der Partnerschaft"],
  probate: ["Probate", "Testamentseröffnung"],
  religion: ["Religion", "Konfession"],
  residence: ["Residence", "Wohnort"],
  retirement: ["Retirement", "Ruhestand", "Pensionierung"],
  separation: ["Separation", "Trennung"],
  title: ["Title", "Titel"],
  will: ["Will", "Testament"],
};

const TYPE_BY_LABEL: ReadonlyMap<string, EventType> = new Map(
  Object.entries(TYPE_LABELS).flatMap(([type, labels]) =>
    labels.map((label): [string, EventType] => [
      foldLabel(label),
      // oxlint-disable-next-line typescript/no-unsafe-type-assertion -- Object.entries widens the keys of TYPE_LABELS to string
      type as EventType,
    ])
  )
);

export const isGenericEventTag = (tag: string): boolean =>
  GENERIC_TAGS.has(tag);

export const isOccurrenceTag = (tag: string): boolean =>
  OCCURRENCE_TAGS.has(tag);

/** The event type a tag stands for, or undefined when it is no event tag. */
export const eventTypeOfTag = (
  tag: string,
  isFamily: boolean
): EventType | undefined => (isFamily ? FAMILY_TAGS : INDIVIDUAL_TAGS).get(tag);

/** The built-in type a TYPE label such as "Militärdienst" names. */
export const eventTypeOfLabel = (
  label: string | undefined
): EventType | undefined =>
  label === undefined ? undefined : TYPE_BY_LABEL.get(foldLabel(label));

export const eventLabelOfType = (type: EventType): string | undefined =>
  type === "custom" ? undefined : TYPE_LABELS[type][0];

/** Events that say a person has died, whatever else the file says. */
export const DEATH_TYPES: ReadonlySet<EventType> = new Set([
  "death",
  "burial",
  "cremation",
]);

const EVENT_DETAIL_TAGS: ReadonlySet<string> = new Set(["DATE", "PLAC"]);

/** Vendor structures such as `_DEG` or `_SEPR` that carry a date or place. */
export const isEventLike = (candidate: GedcomNode): boolean =>
  candidate.tag.startsWith("_") &&
  candidate.pointer === undefined &&
  candidate.children.some((child) => EVENT_DETAIL_TAGS.has(child.tag));

const defaultTag = (type: EventType, isFamily: boolean): string =>
  isFamily
    ? (DEFAULT_FAMILY_TAG[type] ?? "EVEN")
    : DEFAULT_INDIVIDUAL_TAG[type];

/**
 * The type of the tag after `NO`: GEDCOM 7 allows any event tag there, so
 * "never married" is `NO MARR` under the individual.
 */
export const negatedEventTypeOfTag = (
  tag: string,
  isFamily: boolean
): EventType | undefined =>
  eventTypeOfTag(tag, isFamily) ?? eventTypeOfTag(tag, !isFamily);

/**
 * The tag an event is written with: its original tag while that still
 * matches the type, else the standard tag of the type.
 */
export const exportTagOf = (
  event: { type: EventType; gedcomTag: string | null; isNegated: boolean },
  isFamily: boolean
): string => {
  const { gedcomTag, isNegated, type } = event;
  if (!gedcomTag) {
    return defaultTag(type, isFamily);
  }
  if (isGenericEventTag(gedcomTag)) {
    return gedcomTag;
  }
  const known = isNegated
    ? negatedEventTypeOfTag(gedcomTag, isFamily)
    : eventTypeOfTag(gedcomTag, isFamily);
  const matches = known === undefined ? type === "custom" : known === type;
  return matches ? gedcomTag : defaultTag(type, isFamily);
};
