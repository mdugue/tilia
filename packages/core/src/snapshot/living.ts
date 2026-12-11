import { yearOf } from "../dates";
import { fromCanonical } from "../dates/canonical";
import { DAYS_PER_YEAR, todayAsJdn, yearOfJdn } from "../sanity/context";
import type { TargetKind } from "../schema";
import {
  birthOf,
  childrenOf,
  citationsFor,
  deathOf,
  eventsOfPerson,
  parentsOf,
  partnersOf,
  siblingsOf,
} from "./selectors";
import type { Citation, TreeSnapshot } from "./types";

/**
 * Whether a person is alive, as far as the tree can tell. `living` and
 * `deceased` are on record (a flag, a death, a burial); the two presumed
 * states go by when the person was born, or about when, going by their
 * closest relatives; `unknown` when nothing dates them at all.
 */
export type LivingStatus =
  | "living"
  | "deceased"
  | "presumed-living"
  | "presumed-deceased"
  | "unknown";

/** Nobody is presumed alive beyond this age. */
export const PRESUMED_LIFESPAN_YEARS = 110;
/** Years between a parent's birth and a child's, where only one is dated. */
const GENERATION_YEARS = 30;

const bornOn = (snapshot: TreeSnapshot, personId: string): number | null =>
  birthOf(snapshot, personId)?.dateSortMax ?? null;

const latest = (days: readonly (number | null)[]): number | null => {
  const known = days.filter((day) => day !== null);
  return known.length === 0 ? null : Math.max(...known);
};

/**
 * The day the person was born, or about: their own birth or baptism, else
 * what their children, parents, partners and siblings suggest, in that
 * order. Where several relatives are dated, the youngest counts, so that a
 * doubt is settled in favour of "still alive".
 */
const birthEstimate = (
  snapshot: TreeSnapshot,
  personId: string
): number | null => {
  const generation = GENERATION_YEARS * DAYS_PER_YEAR;
  const own = bornOn(snapshot, personId);
  if (own !== null) {
    return own;
  }
  const child = latest(
    childrenOf(snapshot, personId).map((link) => bornOn(snapshot, link.childId))
  );
  if (child !== null) {
    return child - generation;
  }
  const parent = latest(
    parentsOf(snapshot, personId).map((link) => bornOn(snapshot, link.parentId))
  );
  if (parent !== null) {
    return parent + generation;
  }
  return (
    latest(
      partnersOf(snapshot, personId).map((link) =>
        link.partnerId === null ? null : bornOn(snapshot, link.partnerId)
      )
    ) ??
    latest(siblingsOf(snapshot, personId).map((id) => bornOn(snapshot, id)))
  );
};

export const livingStatusOf = (
  snapshot: TreeSnapshot,
  personId: string,
  todayJdn: number = todayAsJdn()
): LivingStatus => {
  const person = snapshot.persons.get(personId);
  // What was said of the person outright comes before what events suggest.
  if (person?.isLiving === true) {
    return "living";
  }
  const death = deathOf(snapshot, personId);
  // A negated death ("did not die") is no death.
  if (person?.isLiving === false || (death && !death.isNegated)) {
    return "deceased";
  }
  const born = birthEstimate(snapshot, personId);
  if (born === null) {
    return "unknown";
  }
  const age = todayJdn - born;
  return age > PRESUMED_LIFESPAN_YEARS * DAYS_PER_YEAR
    ? "presumed-deceased"
    : "presumed-living";
};

/**
 * Whether a person's data is to be treated as that of a living person:
 * anyone not known or presumed to have died. A person nothing dates counts
 * as living, because leaving them out costs less than giving them away.
 */
export const isTreatedAsLiving = (
  snapshot: TreeSnapshot,
  personId: string,
  todayJdn?: number
): boolean => {
  const status = livingStatusOf(snapshot, personId, todayJdn);
  return status !== "deceased" && status !== "presumed-deceased";
};

/**
 * The year of the latest dated citation about a person: when a source last
 * recorded them (a family book "as of 2012"). Null without a dated citation.
 * It reads what the profile cites (D-98): the person, names, parents,
 * unions and events of their own.
 */
export const lastRecordedYearOf = (
  snapshot: TreeSnapshot,
  personId: string
): number | null => {
  const targets: [TargetKind, string][] = [
    ["person", personId],
    ...(snapshot.namesByPerson.get(personId) ?? []).map(
      (name): [TargetKind, string] => ["name", name.id]
    ),
    ...(snapshot.familiesByChild.get(personId) ?? []).map(
      (link): [TargetKind, string] => ["family_child", link.id]
    ),
    ...(snapshot.familiesByPartner.get(personId) ?? []).map(
      (familyId): [TargetKind, string] => ["family", familyId]
    ),
    ...eventsOfPerson(snapshot, personId)
      .filter((entry) => entry.role === "principal")
      .map((entry): [TargetKind, string] => ["event", entry.event.id]),
  ];
  let newest: Citation | null = null;
  for (const [kind, id] of targets) {
    for (const citation of citationsFor(snapshot, kind, id)) {
      const day = citation.dateSortMin;
      if (day !== null && day > (newest?.dateSortMin ?? -Infinity)) {
        newest = citation;
      }
    }
  }
  if (!newest?.dateValue || newest.dateSortMin === null) {
    return null;
  }
  // The year the date names: "after 1990" says 1990, whatever window a
  // sort key adds to an open end.
  return (
    yearOf(fromCanonical(newest.dateValue)) ?? yearOfJdn(newest.dateSortMin)
  );
};

/** Sources this many years old may no longer tell how a person lives. */
export const STALE_RECORD_YEARS = 10;

/**
 * For a person who may still live: the year their sources end, when that
 * lies ten years or more back ("as of 2012"), so what the tree says of them may
 * be out of date. Null otherwise.
 */
export const outdatedRecordYearOf = (
  snapshot: TreeSnapshot,
  personId: string,
  todayJdn: number = todayAsJdn()
): number | null => {
  if (!isTreatedAsLiving(snapshot, personId, todayJdn)) {
    return null;
  }
  const year = lastRecordedYearOf(snapshot, personId);
  const born = birthOf(snapshot, personId)?.dateSortMax ?? null;
  // A record of the birth itself (a birth certificate) says nothing of later.
  const afterBirth = born === null || (year !== null && year > yearOfJdn(born));
  const isStale =
    year !== null && yearOfJdn(todayJdn) - year >= STALE_RECORD_YEARS;
  return isStale && afterBirth ? year : null;
};
