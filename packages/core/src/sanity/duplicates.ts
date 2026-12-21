import { formatYearSpan } from "../dates/format";
import type { Sex } from "../schema";
import {
  childrenOf,
  comparableSex,
  parentsOf,
  partnersOf,
  primaryName,
  referenceNumbersOf,
} from "../snapshot/selectors";
import type { TreeSnapshot } from "../snapshot/types";
import { report, spanOfEvent } from "./context";
import type { PersonFacts, SanityContext } from "./context";
import {
  isUnknownName,
  kinKeysOf,
  MAX_YEAR_DISTANCE,
  sexesConflict,
  shares,
  yearRangeOf,
  yearsClose,
  yearsConflict,
} from "./likeness";
import type { YearRange } from "./likeness";

/** Neighbours compared per person inside one bucket: keeps it linear. */
const NEIGHBOUR_WINDOW = 8;
/** Generations looked up to tell a grandfather from his namesake. */
const LINE_DEPTH = 4;

export interface DuplicateEntry {
  personId: string;
  sex: Sex;
  /** Birth (or baptism), if it is dated. */
  birth: YearRange | null;
  death: YearRange | null;
  /** Tells names apart that sound alike but begin differently. */
  givenKey: string | null;
  /** The person's number in each named list (`REFN` with its `TYPE`). */
  numbers: Map<string, string>;
}

/** Numbers in named lists only: an untyped one may come from anywhere. */
const numbersByList = (
  snapshot: TreeSnapshot,
  personId: string
): Map<string, string> => {
  const numbers = new Map<string, string>();
  for (const { type, value } of referenceNumbersOf(snapshot, personId)) {
    if (type !== null) {
      numbers.set(type, value);
    }
  }
  return numbers;
};

/** Phonetic surname key + given-name key, or `null` if either is not known. */
export const duplicateKeyOf = (
  snapshot: TreeSnapshot,
  personId: string
): string | null => {
  const name = primaryName(snapshot, personId);
  if (
    !name?.cologneSurname ||
    !name.cologneGiven ||
    isUnknownName(name.given)
  ) {
    return null;
  }
  return `${name.cologneSurname}|${name.cologneGiven}`;
};

export const duplicateEntryOf = (
  context: SanityContext,
  personId: string
): DuplicateEntry => {
  const { birth, death } = context.factsOf(personId);
  return {
    birth: yearRangeOf(birth),
    death: yearRangeOf(death),
    givenKey: primaryName(context.snapshot, personId)?.soundexGiven ?? null,
    numbers: numbersByList(context.snapshot, personId),
    personId,
    sex: comparableSex(context.snapshot, personId),
  };
};

/**
 * Both have a number in the same list, and the numbers differ: a family
 * book that counts two persons counts two people, like a brother named
 * after one who died young.
 */
const numbersConflict = (a: DuplicateEntry, b: DuplicateEntry): boolean => {
  for (const [list, value] of a.numbers) {
    const other = b.numbers.get(list);
    if (other !== undefined && other !== value) {
      return true;
    }
  }
  return false;
};

/** The birth is known closely enough to be compared by itself. */
const isDated = ({ birth }: DuplicateEntry): boolean =>
  birth !== null && birth[1] - birth[0] <= MAX_YEAR_DISTANCE;

const isCandidatePair = (a: DuplicateEntry, b: DuplicateEntry): boolean =>
  !sexesConflict(a.sex, b.sex) &&
  yearsClose(a.birth, b.birth) &&
  !numbersConflict(a, b);

const reportPair = (
  context: SanityContext,
  a: DuplicateEntry,
  b: DuplicateEntry
): void => {
  const [first, second] = a.personId < b.personId ? [a, b] : [b, a];
  report(context, "duplicate_candidate", [first.personId, second.personId], {
    ...(first.birth ? { birthYears: formatYearSpan(...first.birth) } : {}),
    ...(second.birth
      ? { otherBirthYears: formatYearSpan(...second.birth) }
      : {}),
  });
};

/** The part of `a` that `b` allows; `a` where the two contradict. */
const narrow = (a: YearRange, b: YearRange): YearRange => {
  const from = Math.max(a[0], b[0]);
  const to = Math.min(a[1], b[1]);
  return from <= to ? [from, to] : a;
};

/**
 * The years a person can have been born in, by their own dates and, where
 * the birth is open, by their other events and by the births of their
 * parents and children.
 */
const possibleBirth = (context: SanityContext, personId: string): YearRange => {
  const { factsOf, limits, snapshot } = context;
  const facts: PersonFacts = factsOf(personId);
  let range: YearRange = [Number.NEGATIVE_INFINITY, Number.POSITIVE_INFINITY];
  const birth = yearRangeOf(facts.birth);
  if (birth) {
    range = birth;
  }
  const familyEvents = (snapshot.familiesByPartner.get(personId) ?? []).flatMap(
    (familyId) => snapshot.eventsByFamily.get(familyId) ?? []
  );
  for (const event of [...facts.events, ...familyEvents]) {
    const years = yearRangeOf(spanOfEvent(event));
    if (years) {
      range = narrow(range, [years[0] - limits.maxAge, years[1]]);
    }
  }
  const oldest = Math.max(limits.maxFatherAge, limits.maxMotherAge);
  for (const { childId, relation } of childrenOf(snapshot, personId)) {
    const years = yearRangeOf(factsOf(childId).birth);
    if (years && relation === "biological") {
      range = narrow(range, [
        years[0] - oldest,
        years[1] - limits.minParentAge,
      ]);
    }
  }
  for (const { parentId, relation } of parentsOf(snapshot, personId)) {
    const years = yearRangeOf(factsOf(parentId).birth);
    if (years && relation === "biological") {
      range = narrow(range, [
        years[0] + limits.minParentAge,
        years[1] + oldest,
      ]);
    }
  }
  return range;
};

/** One of the two was dead before the other was born. */
const livedApart = (a: DuplicateEntry, b: DuplicateEntry): boolean =>
  (a.death !== null && b.birth !== null && a.death[1] < b.birth[0]) ||
  (b.death !== null && a.birth !== null && b.death[1] < a.birth[0]);

const isInLineOf = (
  snapshot: TreeSnapshot,
  personId: string,
  ancestorId: string
): boolean => {
  let generation = [personId];
  for (let depth = 0; depth < LINE_DEPTH; depth += 1) {
    generation = generation.flatMap((id) =>
      parentsOf(snapshot, id).map((link) => link.parentId)
    );
    if (generation.includes(ancestorId)) {
      return true;
    }
  }
  return false;
};

/** Partners, or one descends from the other: named alike, but two people. */
const areKnownAsTwo = (snapshot: TreeSnapshot, a: string, b: string): boolean =>
  partnersOf(snapshot, a).some((link) => link.partnerId === b) ||
  isInLineOf(snapshot, a, b) ||
  isInLineOf(snapshot, b, a);

/**
 * Pairs in which a birth is missing or wide open. The name alone says
 * little in a large tree, so nothing may speak against the two (dates,
 * generation, descent), and something has to speak for them: a relative
 * they share or who has the same name, the same year of death, or that no
 * one else of that name comes into question for either.
 */
const checkOpenBirths = (
  context: SanityContext,
  entries: DuplicateEntry[]
): void => {
  const { snapshot } = context;
  const open = entries.filter((entry) => !isDated(entry));
  if (open.length === 0) {
    return;
  }
  const births = new Map(
    entries.map(({ personId }) => [personId, possibleBirth(context, personId)])
  );
  const pairs: [DuplicateEntry, DuplicateEntry][] = [];
  const matches = new Map<string, number>();
  const count = ({ personId }: DuplicateEntry) => {
    matches.set(personId, (matches.get(personId) ?? 0) + 1);
  };
  const seen = new Set<string>();
  for (const entry of open) {
    seen.add(entry.personId);
    for (const other of entries) {
      if (
        !seen.has(other.personId) &&
        entry.givenKey === other.givenKey &&
        !sexesConflict(entry.sex, other.sex) &&
        !numbersConflict(entry, other) &&
        !yearsConflict(
          births.get(entry.personId) ?? null,
          births.get(other.personId) ?? null
        ) &&
        !yearsConflict(entry.death, other.death) &&
        !livedApart(entry, other) &&
        !areKnownAsTwo(snapshot, entry.personId, other.personId)
      ) {
        pairs.push([entry, other]);
        count(entry);
        count(other);
      }
    }
  }
  const kin = new Map<string, Set<string>>();
  const kinOf = (personId: string): Set<string> => {
    const keys = kin.get(personId) ?? kinKeysOf(snapshot, personId);
    kin.set(personId, keys);
    return keys;
  };
  for (const [a, b] of pairs) {
    const onlyMatch =
      matches.get(a.personId) === 1 && matches.get(b.personId) === 1;
    if (
      onlyMatch ||
      yearsClose(a.death, b.death) ||
      shares(kinOf(a.personId), kinOf(b.personId))
    ) {
      reportPair(context, a, b);
    }
  }
};

/**
 * Compares the persons sharing one name key. Those with a dated birth are
 * sorted by it and each one is compared with its next few neighbours only.
 */
export const checkDuplicateBucket = (
  context: SanityContext,
  entries: DuplicateEntry[]
): void => {
  const firstYear = ({ birth }: DuplicateEntry): number => birth?.[0] ?? 0;
  const sorted = entries
    .filter(isDated)
    .toSorted(
      (a, b) =>
        firstYear(a) - firstYear(b) || a.personId.localeCompare(b.personId)
    );
  for (const [index, entry] of sorted.entries()) {
    for (const other of sorted.slice(index + 1, index + 1 + NEIGHBOUR_WINDOW)) {
      if (isCandidatePair(entry, other)) {
        reportPair(context, entry, other);
      }
    }
  }
  checkOpenBirths(context, entries);
};

/** Groups all persons by name key. */
export const duplicateBuckets = (
  context: SanityContext
): Map<string, DuplicateEntry[]> => {
  const buckets = new Map<string, DuplicateEntry[]>();
  for (const personId of context.snapshot.persons.keys()) {
    const key = duplicateKeyOf(context.snapshot, personId);
    if (key !== null) {
      const entry = duplicateEntryOf(context, personId);
      const bucket = buckets.get(key);
      if (bucket) {
        bucket.push(entry);
      } else {
        buckets.set(key, [entry]);
      }
    }
  }
  return buckets;
};

/** The bucket of one person (for the live check in the editor). */
export const duplicateBucketOf = (
  context: SanityContext,
  personId: string
): DuplicateEntry[] => {
  const key = duplicateKeyOf(context.snapshot, personId);
  const bucket: DuplicateEntry[] = [];
  if (key === null) {
    return bucket;
  }
  for (const otherId of context.snapshot.persons.keys()) {
    if (duplicateKeyOf(context.snapshot, otherId) === key) {
      bucket.push(duplicateEntryOf(context, otherId));
    }
  }
  return bucket;
};
