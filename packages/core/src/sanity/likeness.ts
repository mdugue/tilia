import type { Sex } from "../schema";
import { childrenOf, parentsOf, partnersOf } from "../snapshot/selectors";
import type { TreeSnapshot } from "../snapshot/types";
import { yearOfJdn } from "./context";

/** Years two dates of one person's life may lie apart. */
export const MAX_YEAR_DISTANCE = 2;

const isDefinite = (sex: Sex): boolean => sex === "M" || sex === "F";

/** Both sexes are known and differ: the two are not one person. */
export const sexesConflict = (a: Sex, b: Sex): boolean =>
  isDefinite(a) && isDefinite(b) && a !== b;

/** The first and the last year a date may mean. */
export type YearRange = readonly [number, number];

export const yearRangeOf = (
  days: { min: number; max: number } | null
): YearRange | null =>
  days ? [yearOfJdn(days.min), yearOfJdn(days.max)] : null;

/**
 * The two dates cannot mean the same day, give or take the tolerance. An
 * open date ("after 1900") covers a whole generation, so only the years
 * between the ranges speak against it, not their width.
 */
export const yearsConflict = (
  a: YearRange | null,
  b: YearRange | null
): boolean =>
  a !== null &&
  b !== null &&
  Math.max(a[0], b[0]) - Math.min(a[1], b[1]) > MAX_YEAR_DISTANCE;

/** Both dates together span no more than the tolerance. */
export const yearsClose = (a: YearRange | null, b: YearRange | null): boolean =>
  a !== null &&
  b !== null &&
  Math.max(a[1], b[1]) - Math.min(a[0], b[0]) <= MAX_YEAR_DISTANCE;

export type KinRelation = "parent" | "partner" | "child";

export const relativesOf = (
  snapshot: TreeSnapshot,
  personId: string
): [KinRelation, string][] => [
  ...parentsOf(snapshot, personId).map((link): [KinRelation, string] => [
    "parent",
    link.parentId,
  ]),
  ...partnersOf(snapshot, personId).flatMap((link): [KinRelation, string][] =>
    link.partnerId ? [["partner", link.partnerId]] : []
  ),
  ...childrenOf(snapshot, personId).map((link): [KinRelation, string] => [
    "child",
    link.childId,
  ]),
];

/** What people write where a given name is not known ("N. N."). */
const UNKNOWN_NAME =
  /^(?:n\W*n\W*|\W+|unbekannt|unknown|inconnue?|desconocid[oa]|desconhecid[oa])$/iu;

export const isUnknownName = (given: string | null): boolean =>
  given === null || UNKNOWN_NAME.test(given.trim());

/** `surname|given` phonetic keys of every name the person has. */
export const nameKeysOf = (
  snapshot: TreeSnapshot,
  personId: string
): Set<string> => {
  const keys = new Set<string>();
  for (const name of snapshot.namesByPerson.get(personId) ?? []) {
    if (
      name.cologneGiven &&
      name.cologneSurname &&
      !isUnknownName(name.given)
    ) {
      keys.add(`${name.cologneSurname}|${name.cologneGiven}`);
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
