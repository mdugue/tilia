import { formatYearSpan } from "../dates/format";
import type { Sex } from "../schema";
import {
  comparableSex,
  primaryName,
  referenceNumbersOf,
} from "../snapshot/selectors";
import type { TreeSnapshot } from "../snapshot/types";
import { report, yearOfJdn } from "./context";
import type { SanityContext } from "./context";

/** Birth years (whole ranges) must lie within this many years. */
export const MAX_YEAR_DISTANCE = 2;
/** Neighbours compared per person inside one bucket: keeps it linear. */
const NEIGHBOUR_WINDOW = 8;

export interface DuplicateEntry {
  personId: string;
  sex: Sex;
  yearMin: number;
  yearMax: number;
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

/** Phonetic surname key + given-name key, or `null` if either is missing. */
export const duplicateKeyOf = (
  snapshot: TreeSnapshot,
  personId: string
): string | null => {
  const name = primaryName(snapshot, personId);
  if (!name?.cologneSurname || !name.cologneGiven) {
    return null;
  }
  return `${name.cologneSurname}|${name.cologneGiven}`;
};

/** Only persons with a dated birth (or baptism) take part. */
export const duplicateEntryOf = (
  context: SanityContext,
  personId: string
): DuplicateEntry | null => {
  const { birth } = context.factsOf(personId);
  const person = context.snapshot.persons.get(personId);
  if (!birth || !person) {
    return null;
  }
  return {
    numbers: numbersByList(context.snapshot, personId),
    personId,
    sex: comparableSex(context.snapshot, personId),
    yearMax: yearOfJdn(birth.max),
    yearMin: yearOfJdn(birth.min),
  };
};

const isDefinite = (sex: Sex): boolean => sex === "M" || sex === "F";

/** Both sexes are known and differ: the two are not one person. */
export const sexesConflict = (a: Sex, b: Sex): boolean =>
  isDefinite(a) && isDefinite(b) && a !== b;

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

const isCandidatePair = (a: DuplicateEntry, b: DuplicateEntry): boolean => {
  const distance =
    Math.max(a.yearMax, b.yearMax) - Math.min(a.yearMin, b.yearMin);
  return (
    !sexesConflict(a.sex, b.sex) &&
    distance <= MAX_YEAR_DISTANCE &&
    !numbersConflict(a, b)
  );
};

const reportPair = (
  context: SanityContext,
  a: DuplicateEntry,
  b: DuplicateEntry
): void => {
  const [first, second] = a.personId < b.personId ? [a, b] : [b, a];
  report(context, "duplicate_candidate", [first.personId, second.personId], {
    birthYears: formatYearSpan(first.yearMin, first.yearMax),
    otherBirthYears: formatYearSpan(second.yearMin, second.yearMax),
  });
};

/**
 * Compares the persons sharing one name key. They are sorted by birth year
 * and each one is compared with its next few neighbours only.
 */
export const checkDuplicateBucket = (
  context: SanityContext,
  entries: DuplicateEntry[]
): void => {
  const sorted = entries.toSorted(
    (a, b) => a.yearMin - b.yearMin || a.personId.localeCompare(b.personId)
  );
  for (const [index, entry] of sorted.entries()) {
    for (const other of sorted.slice(index + 1, index + 1 + NEIGHBOUR_WINDOW)) {
      if (isCandidatePair(entry, other)) {
        reportPair(context, entry, other);
      }
    }
  }
};

/** Groups all persons by name key. */
export const duplicateBuckets = (
  context: SanityContext
): Map<string, DuplicateEntry[]> => {
  const buckets = new Map<string, DuplicateEntry[]>();
  for (const personId of context.snapshot.persons.keys()) {
    const key = duplicateKeyOf(context.snapshot, personId);
    const entry = key === null ? null : duplicateEntryOf(context, personId);
    if (key !== null && entry) {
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
      const entry = duplicateEntryOf(context, otherId);
      if (entry) {
        bucket.push(entry);
      }
    }
  }
  return bucket;
};
