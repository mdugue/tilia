import { formatYearSpan } from "../dates/format";
import { keptApart, pairKey } from "../duplicates/apart";
import { ancestorsOf } from "../kinship/graph";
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
import type { SanityContext } from "./context";
import {
  isCloselyDated,
  kinKeysOf,
  livedApart,
  nameKeyOf,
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
  return name ? nameKeyOf(name) : null;
};

export const duplicateEntryOf = (
  context: SanityContext,
  personId: string
): DuplicateEntry => {
  const { birth, death } = context.factsOf(personId);
  return {
    birth: yearRangeOf(context.snapshot, birth),
    death: yearRangeOf(context.snapshot, death),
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
const isDated = ({ birth }: DuplicateEntry): boolean => isCloselyDated(birth);

const isCandidatePair = (a: DuplicateEntry, b: DuplicateEntry): boolean =>
  !sexesConflict(a.sex, b.sex) &&
  yearsClose(a.birth, b.birth) &&
  !numbersConflict(a, b);

/** The years in signs every language reads: "1856", "1883/85", "≥ 1901". */
const yearsText = ([from, to]: YearRange): string => {
  if (from === Number.NEGATIVE_INFINITY) {
    return `≤ ${to}`;
  }
  return to === Number.POSITIVE_INFINITY
    ? `≥ ${from}`
    : formatYearSpan(from, to);
};

const reportPair = (
  context: SanityContext,
  a: DuplicateEntry,
  b: DuplicateEntry
): void => {
  if (keptApart(context.snapshot).has(pairKey(a.personId, b.personId))) {
    return;
  }
  const [first, second] = a.personId < b.personId ? [a, b] : [b, a];
  report(context, "duplicate_candidate", [first.personId, second.personId], {
    ...(first.birth ? { birthYears: yearsText(first.birth) } : {}),
    ...(second.birth ? { otherBirthYears: yearsText(second.birth) } : {}),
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
  const facts = factsOf(personId);
  let range: YearRange = yearRangeOf(snapshot, facts.birth) ?? [
    Number.NEGATIVE_INFINITY,
    Number.POSITIVE_INFINITY,
  ];
  const familyEvents = (snapshot.familiesByPartner.get(personId) ?? []).flatMap(
    (familyId) => snapshot.eventsByFamily.get(familyId) ?? []
  );
  for (const event of [...facts.events, ...familyEvents]) {
    const years = yearRangeOf(snapshot, spanOfEvent(event));
    if (years) {
      range = narrow(range, [years[0] - limits.maxAge, years[1]]);
    }
  }
  const oldest = Math.max(limits.maxFatherAge, limits.maxMotherAge);
  for (const { childId, relation } of childrenOf(snapshot, personId)) {
    const years = yearRangeOf(snapshot, factsOf(childId).birth);
    if (years && relation === "biological") {
      range = narrow(range, [
        years[0] - oldest,
        years[1] - limits.minParentAge,
      ]);
    }
  }
  for (const { parentId, relation } of parentsOf(snapshot, personId)) {
    const years = yearRangeOf(snapshot, factsOf(parentId).birth);
    if (years && relation === "biological") {
      range = narrow(range, [
        years[0] + limits.minParentAge,
        years[1] + oldest,
      ]);
    }
  }
  return range;
};

const isInLineOf = (
  snapshot: TreeSnapshot,
  personId: string,
  ancestorId: string
): boolean =>
  ancestorsOf(snapshot, personId, { maxGenerations: LINE_DEPTH }).has(
    ancestorId
  );

/** Partners, or one descends from the other: named alike, but two people. */
const areKnownAsTwo = (snapshot: TreeSnapshot, a: string, b: string): boolean =>
  partnersOf(snapshot, a).some((link) => link.partnerId === b) ||
  isInLineOf(snapshot, a, b) ||
  isInLineOf(snapshot, b, a);

/** `read` with its answers kept, for as long as one check runs. */
const remembered = <T>(read: (personId: string) => T) => {
  const known = new Map<string, T>();
  return (personId: string): T => {
    const value = known.get(personId) ?? read(personId);
    known.set(personId, value);
    return value;
  };
};

/**
 * Pairs in which a birth is missing or wide open. The name alone says
 * little in a large tree, so nothing may speak against the two (dates,
 * generation, descent), and something has to speak for them: a relative
 * they share or who has the same name, the same year of death, or that no
 * one else of that name comes into question for either.
 */
const checkOpenBirths = (
  context: SanityContext,
  entries: DuplicateEntry[],
  only?: string
): void => {
  const { snapshot } = context;
  const open = entries.filter((entry) => !isDated(entry));
  if (open.length === 0) {
    return;
  }
  const birthOf = remembered((personId) => possibleBirth(context, personId));
  const kinOf = remembered((personId) => kinKeysOf(snapshot, personId));
  const comeIntoQuestion = (a: DuplicateEntry, b: DuplicateEntry): boolean =>
    a.givenKey === b.givenKey &&
    !sexesConflict(a.sex, b.sex) &&
    !numbersConflict(a, b) &&
    !yearsConflict(a.death, b.death) &&
    !livedApart(a, b) &&
    !yearsConflict(birthOf(a.personId), birthOf(b.personId)) &&
    !areKnownAsTwo(snapshot, a.personId, b.personId);
  const matches = new Map<string, DuplicateEntry[]>();
  const matchesOf = (entry: DuplicateEntry): DuplicateEntry[] => {
    let found = matches.get(entry.personId);
    if (!found) {
      found = (isDated(entry) ? open : entries).filter(
        (other) => other !== entry && comeIntoQuestion(entry, other)
      );
      matches.set(entry.personId, found);
    }
    return found;
  };
  const isOnlyMatch = (a: DuplicateEntry, b: DuplicateEntry): boolean =>
    matchesOf(a).length === 1 && matchesOf(b).length === 1;
  const done = new Set<string>();
  const from = only
    ? entries.filter(({ personId }) => personId === only)
    : open;
  for (const entry of from) {
    for (const other of matchesOf(entry)) {
      if (
        !done.has(other.personId) &&
        (yearsClose(entry.death, other.death) ||
          shares(kinOf(entry.personId), kinOf(other.personId)) ||
          isOnlyMatch(entry, other))
      ) {
        reportPair(context, entry, other);
      }
    }
    done.add(entry.personId);
  }
};

/**
 * Compares the persons sharing one name key. Those with a dated birth are
 * sorted by it and each one is compared with its next few neighbours only.
 * With `only`, the pairs with an open birth are those of that person.
 */
export const checkDuplicateBucket = (
  context: SanityContext,
  entries: DuplicateEntry[],
  only?: string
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
  checkOpenBirths(context, entries, only);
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
