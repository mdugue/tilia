import {
  addChild,
  addCitation,
  addEvent,
  addFamily,
  addPerson,
  addParticipant,
  addSource,
  colognePhonetic,
  formatDate,
  linkMedia,
  parseDate,
  principalEvent,
  readFeastDate,
} from "@urahn/core";
import type {
  CropRect,
  FeastCalendar,
  FeastReading,
  HistoricalDate,
  Locale,
  Sex,
  TreeSnapshot,
  Tx,
} from "@urahn/core";

/** One person named in the entry: either someone already in the tree or new. */
export interface NamedPerson {
  given: string;
  surname: string;
  /** Set once the user said the entry means this person of the tree. */
  matchId: string | null;
}

export interface BaptismEntry {
  /** The date as the church book writes it ("Dominica Laetare 1743"). */
  dateText: string;
  calendar: FeastCalendar;
  birthText: string;
  placeId: string | null;
  child: NamedPerson;
  sex: Sex;
  father: NamedPerson;
  mother: NamedPerson;
  /** One godparent per line, as written. */
  godparents: string;
  page: string;
  transcription: string;
  region: CropRect;
}

export const emptyPerson = (): NamedPerson => ({
  given: "",
  matchId: null,
  surname: "",
});

export const emptyEntry = (): BaptismEntry => ({
  birthText: "",
  calendar: "GREGORIAN",
  child: emptyPerson(),
  dateText: "",
  father: emptyPerson(),
  godparents: "",
  mother: emptyPerson(),
  page: "",
  placeId: null,
  region: { height: 0.3, width: 0.8, x: 0.1, y: 0.1 },
  sex: "U",
  transcription: "",
});

export type EntryDate =
  | { kind: "feast"; reading: FeastReading; date: HistoricalDate }
  | { kind: "plain"; date: HistoricalDate }
  | { kind: "none" };

/**
 * The baptism date: a church-year phrase is computed in the chosen
 * calendar, anything else goes through the ordinary date parser.
 */
export const readEntryDate = (
  text: string,
  calendar: FeastCalendar,
  locale: Locale
): EntryDate => {
  if (text.trim() === "") {
    return { kind: "none" };
  }
  const reading = readFeastDate(text, calendar);
  if (reading) {
    return {
      date: {
        date: reading.date,
        kind: "point",
        phrase: text.trim(),
        qualifier: "EXACT",
      },
      kind: "feast",
      reading,
    };
  }
  const date = parseDate(text, { locale });
  return date ? { date, kind: "plain" } : { kind: "none" };
};

export interface Candidate {
  personId: string;
  /** "exact": spelled the same; "sound": sounds the same. */
  reason: "exact" | "sound";
}

const MAX_CANDIDATES = 4;
const FEMALE_FORM = /(?<=[a-zäöüß]{3})in$/u;

/** Letters that old spellings swap at the start of a name (Carl/Karl, Jacob/Iacob). */
const FIRST_LETTER: Record<string, string> = {
  c: "k",
  j: "i",
  v: "f",
  y: "i",
  z: "k",
};

const initialOf = (name: string): string => {
  const letter = name.charAt(0).toLowerCase();
  return FIRST_LETTER[letter] ?? letter;
};

/**
 * Two given names that may be the same: same sound (Cologne phonetics) and
 * the same first letter, so that "Anna" does not pass for "Johann".
 */
const soundsAlike = (typed: string, known: string): boolean =>
  known !== "" &&
  initialOf(typed) === initialOf(known) &&
  colognePhonetic(typed) === colognePhonetic(known);

/**
 * Persons of the tree the written name may mean: same spelling first, then
 * same sound (Cologne phonetics on given name and surname). The sex rules
 * out the rest where it is known.
 */
export const candidatesFor = (
  snapshot: TreeSnapshot,
  person: NamedPerson,
  sex: Sex | null
): Candidate[] => {
  const surname = person.surname.trim();
  const givens = person.given
    .trim()
    .split(/\s+/u)
    .filter((part) => part.length >= 2);
  if (surname.length < 2 || givens.length === 0) {
    return [];
  }
  // Church books often give a woman's surname in the female form: "Bergerin".
  const surnameKeys = new Set(
    [surname, surname.replace(FEMALE_FORM, "")].map(colognePhonetic)
  );
  const found: Candidate[] = [];
  for (const [personId, names] of snapshot.namesByPerson) {
    const known = snapshot.persons.get(personId);
    if (!known || (sex && known.sex !== "U" && known.sex !== sex)) {
      continue;
    }
    const fits = names.find((name) => {
      const parts = (name.given ?? "").split(/\s+/u);
      return (
        surnameKeys.has(name.cologneSurname ?? "") &&
        givens.every((typed) => parts.some((part) => soundsAlike(typed, part)))
      );
    });
    if (!fits) {
      continue;
    }
    const exact =
      fits.surname?.toLowerCase() === surname.toLowerCase() &&
      givens.every((typed) =>
        (fits.given ?? "").toLowerCase().includes(typed.toLowerCase())
      );
    found.push({
      personId,
      reason: exact ? "exact" : "sound",
    });
  }
  return found
    .toSorted(
      (a, b) => Number(b.reason === "exact") - Number(a.reason === "exact")
    )
    .slice(0, MAX_CANDIDATES);
};

const hasName = (person: NamedPerson): boolean =>
  person.matchId !== null ||
  person.given.trim() !== "" ||
  person.surname.trim() !== "";

/** Why the entry cannot be stored yet, as a key of the workbench texts. */
export const problemOf = (
  entry: BaptismEntry,
  date: EntryDate
): "noChild" | "noDate" | null => {
  if (!hasName(entry.child)) {
    return "noChild";
  }
  if (date.kind === "none") {
    return "noDate";
  }
  return null;
};

/** How many fields differ from an empty entry: the count of changes. */
export const countChanges = (entry: BaptismEntry): number => {
  const empty = emptyEntry();
  const texts = [
    entry.dateText,
    entry.birthText,
    entry.godparents,
    entry.page,
    entry.transcription,
    ...[entry.child, entry.father, entry.mother].flatMap((person) => [
      person.given,
      person.surname,
    ]),
  ].filter((text) => text.trim() !== "").length;
  const matches = [entry.child, entry.father, entry.mother].filter(
    (person) => person.matchId
  ).length;
  const choices = [entry.placeId !== null, entry.sex !== empty.sex].filter(
    Boolean
  ).length;
  return texts + matches + choices;
};

/** The baptism of a child the user said is already in the tree. */
export const knownBaptism = (snapshot: TreeSnapshot, entry: BaptismEntry) =>
  entry.child.matchId
    ? principalEvent(snapshot, entry.child.matchId, ["baptism"])
    : undefined;

const personOf = (tx: Tx, person: NamedPerson, sex: Sex): string | null => {
  if (person.matchId) {
    return person.matchId;
  }
  if (!hasName(person)) {
    return null;
  }
  return addPerson(tx, {
    name: {
      given: person.given.trim() || null,
      surname: person.surname.trim() || null,
    },
    sex,
  });
};

const familyOf = (
  snapshot: TreeSnapshot,
  tx: Tx,
  fatherId: string | null,
  motherId: string | null
): string | null => {
  if (!fatherId && !motherId) {
    return null;
  }
  const own = fatherId ?? motherId ?? "";
  for (const familyId of snapshot.familiesByPartner.get(own) ?? []) {
    const partners = (snapshot.partnersByFamily.get(familyId) ?? []).map(
      (p) => p.personId
    );
    const both = fatherId !== null && motherId !== null;
    const partnerOfOwn = own === fatherId ? motherId : fatherId;
    const other = both ? partnerOfOwn : null;
    if (other === null ? partners.length === 1 : partners.includes(other)) {
      return familyId;
    }
  }
  return addFamily(tx, { partner1Id: fatherId, partner2Id: motherId });
};

/** The source the scan belongs to, or a new church book named after it. */
const sourceOf = (
  snapshot: TreeSnapshot,
  tx: Tx,
  mediaId: string,
  title: string
): string => {
  const linked = (snapshot.mediaLinksByMedia.get(mediaId) ?? []).find(
    (link) =>
      link.targetKind === "source" && snapshot.sources.has(link.targetId)
  );
  return linked?.targetId ?? addSource(tx, { title, type: "church_book" });
};

export interface WriteInput {
  snapshot: TreeSnapshot;
  entry: BaptismEntry;
  date: EntryDate;
  mediaId: string;
  mediaTitle: string;
  locale: Locale;
}

/**
 * Stores the entry: the child (and parents, unless they are already in the
 * tree), the union between the parents, the baptism with its godparents as
 * written, a birth if the book gives one, and a citation of the scan whose
 * framed region shows the entry.
 */
export const writeEntry = (tx: Tx, input: WriteInput): void => {
  const { snapshot, entry, date, locale } = input;
  const childId = personOf(tx, entry.child, entry.sex);
  if (!childId) {
    return;
  }
  const fatherId = personOf(tx, entry.father, "M");
  const motherId = personOf(tx, entry.mother, "F");
  const familyId = familyOf(snapshot, tx, fatherId, motherId);
  const alreadyChild =
    familyId !== null &&
    (snapshot.childrenByFamily.get(familyId) ?? []).some(
      (child) => child.childId === childId
    );
  if (familyId && !alreadyChild) {
    addChild(tx, familyId, childId);
  }
  const godparents = entry.godparents
    .split("\n")
    .map((line) => line.trim())
    .filter((line) => line !== "")
    .map((name) => ({
      personId: null,
      personPhrase: name,
      role: "godparent" as const,
    }));
  const known = knownBaptism(snapshot, entry);
  let baptismId = known?.id;
  if (known) {
    // The baptism is already in the tree: the entry becomes its evidence.
    if ((snapshot.participantsByEvent.get(known.id) ?? []).length <= 1) {
      for (const [index, godparent] of godparents.entries()) {
        addParticipant(tx, known.id, godparent, index + 1);
      }
    }
  } else {
    baptismId = addEvent(tx, {
      date: date.kind === "none" ? null : date.date,
      participants: godparents,
      placeId: entry.placeId,
      principalId: childId,
      type: "baptism",
    });
  }
  const targets = [
    { id: baptismId ?? "", kind: "event" as const },
    { id: childId, kind: "person" as const },
  ];
  const hasBirth = principalEvent(snapshot, childId, ["birth"]) !== undefined;
  const birth =
    entry.birthText.trim() && !hasBirth
      ? parseDate(entry.birthText, { locale })
      : null;
  if (birth) {
    const birthId = addEvent(tx, {
      date: birth,
      principalId: childId,
      type: "birth",
    });
    targets.push({ id: birthId, kind: "event" as const });
  }
  const citationId = addCitation(tx, {
    date: date.kind === "none" ? null : date.date,
    page: entry.page.trim() || null,
    sourceId: sourceOf(snapshot, tx, input.mediaId, input.mediaTitle),
    targets,
    transcription: entry.transcription.trim() || null,
  });
  linkMedia(
    tx,
    input.mediaId,
    { id: citationId, kind: "citation" },
    { cropRect: entry.region }
  );
};

/** The computed day as the user reads it. */
export const shownDate = (date: HistoricalDate, locale: Locale): string => {
  // The phrase is what the book wrote; here the computed day is wanted.
  const day = { ...date };
  if ("phrase" in day) {
    delete day.phrase;
  }
  return formatDate(day, locale);
};
