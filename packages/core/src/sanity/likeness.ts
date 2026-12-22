import { fromCanonical } from "../dates/canonical";
import type { HistoricalDate } from "../dates/types";
import type { Sex } from "../schema";
import { relativesOf } from "../snapshot/selectors";
import type { PersonName, TreeSnapshot } from "../snapshot/types";
import { yearOfJdn } from "./context";
import type { Span } from "./context";

/** Years two dates of one person's life may lie apart. */
const MAX_YEAR_DISTANCE = 2;

const isDefinite = (sex: Sex): boolean => sex === "M" || sex === "F";

/** Both sexes are known and differ: the two are not one person. */
export const sexesConflict = (a: Sex, b: Sex): boolean =>
  isDefinite(a) && isDefinite(b) && a !== b;

/** The first and the last year a date may mean; an open side is infinite. */
export type YearRange = readonly [number, number];

const isOpenBefore = (date: HistoricalDate): boolean =>
  date.kind === "before" || (date.kind === "period" && !date.from);

const isOpenAfter = (date: HistoricalDate): boolean =>
  date.kind === "after" || (date.kind === "period" && !date.to);

/**
 * The years of an event's days. The stored days end an open side after a
 * generation, for sorting only (`dates/sort.ts`): "after 1900" does not
 * speak against 1930, so here that side stays open.
 */
export const yearRangeOf = (
  snapshot: TreeSnapshot,
  days: Span | null
): YearRange | null => {
  if (!days) {
    return null;
  }
  const value = snapshot.events.get(days.eventId)?.dateValue;
  const date = value ? fromCanonical(value) : null;
  return [
    date && isOpenBefore(date) ? Number.NEGATIVE_INFINITY : yearOfJdn(days.min),
    date && isOpenAfter(date) ? Number.POSITIVE_INFINITY : yearOfJdn(days.max),
  ];
};

/** The years between two dates; none (0 or less) where one is not known. */
export const yearsApart = (a: YearRange | null, b: YearRange | null): number =>
  a && b ? Math.max(a[0], b[0]) - Math.min(a[1], b[1]) : 0;

/**
 * The two dates cannot mean the same day, give or take the tolerance: years
 * lie between them. How wide they are does not speak against it.
 */
export const yearsConflict = (
  a: YearRange | null,
  b: YearRange | null
): boolean => yearsApart(a, b) > MAX_YEAR_DISTANCE;

/** Both dates together span no more than the tolerance. */
export const yearsClose = (a: YearRange | null, b: YearRange | null): boolean =>
  a !== null &&
  b !== null &&
  Math.max(a[1], b[1]) - Math.min(a[0], b[0]) <= MAX_YEAR_DISTANCE;

/** One of the two was dead before the other was born. */
export const livedApart = (
  a: { birth: YearRange | null; death: YearRange | null },
  b: { birth: YearRange | null; death: YearRange | null }
): boolean =>
  (a.death !== null && b.birth !== null && a.death[1] < b.birth[0]) ||
  (b.death !== null && a.birth !== null && b.death[1] < a.birth[0]);

/** The date is no wider than the tolerance, so it can confirm something. */
export const isCloselyDated = (years: YearRange | null): boolean =>
  yearsClose(years, years);

/** What people write where a given name is not known ("N. N."). */
const UNKNOWN_NAME =
  /^(?:n\W*n\W*|\W+|unbekannt|unknown|inconnue?|desconocid[oa]|desconhecid[oa])$/iu;

export const isUnknownName = (given: string | null): boolean =>
  given === null || UNKNOWN_NAME.test(given.trim());

/** Phonetic `surname|given` key, or `null` if either is not known. */
export const nameKeyOf = (name: PersonName): string | null =>
  name.cologneSurname && name.cologneGiven && !isUnknownName(name.given)
    ? `${name.cologneSurname}|${name.cologneGiven}`
    : null;

/** `surname|given` phonetic keys of every name the person has. */
export const nameKeysOf = (
  snapshot: TreeSnapshot,
  personId: string
): Set<string> => {
  const keys = new Set<string>();
  for (const name of snapshot.namesByPerson.get(personId) ?? []) {
    const key = nameKeyOf(name);
    if (key !== null) {
      keys.add(key);
    }
  }
  return keys;
};

/** The person's relatives by id and by the sound of their names. */
export const kinKeysOf = (
  snapshot: TreeSnapshot,
  personId: string
): Set<string> => {
  const keys = new Set<string>();
  for (const [relation, relativeId] of relativesOf(snapshot, personId)) {
    keys.add(`${relation}:${relativeId}`);
    for (const key of nameKeysOf(snapshot, relativeId)) {
      keys.add(`${relation}:${key}`);
    }
  }
  return keys;
};

export const shares = (
  a: ReadonlySet<string>,
  b: ReadonlySet<string>
): boolean => {
  for (const key of a) {
    if (b.has(key)) {
      return true;
    }
  }
  return false;
};
