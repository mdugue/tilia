import { yearOf } from "../dates";
import { fromCanonical } from "../dates/canonical";
import {
  DAYS_PER_YEAR,
  spanOfEvent,
  todayAsJdn,
  yearOfJdn,
} from "../sanity/context";
import type { Span } from "../sanity/context";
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
 * closest relatives; `unknown` when nothing dates them, or only a birth
 * "after 1890", which can be a lifetime ago or last year.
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

/** The own birth or baptism; "after 1890" leaves its later side open. */
const birthSpanOf = (snapshot: TreeSnapshot, personId: string): Span | null => {
  const birth = birthOf(snapshot, personId);
  return birth ? spanOfEvent(birth) : null;
};

/** The last day somebody can have been born on, where a date sets one. */
const bornBy = (snapshot: TreeSnapshot, personId: string): number | null => {
  const day = birthSpanOf(snapshot, personId)?.max;
  return day !== undefined && Number.isFinite(day) ? day : null;
};

const latest = (days: readonly (number | null)[]): number | null => {
  const known = days.filter((day) => day !== null);
  return known.length === 0 ? null : Math.max(...known);
};

/**
 * About when a person was born, as their children, parents, partners and
 * siblings suggest, in that order. Where several of them are dated, the
 * youngest counts, so that a doubt is settled in favour of "still alive".
 */
const birthByRelatives = (
  snapshot: TreeSnapshot,
  personId: string
): number | null => {
  const generation = GENERATION_YEARS * DAYS_PER_YEAR;
  const child = latest(
    childrenOf(snapshot, personId).map((link) => bornBy(snapshot, link.childId))
  );
  if (child !== null) {
    return child - generation;
  }
  const parent = latest(
    parentsOf(snapshot, personId).map((link) => bornBy(snapshot, link.parentId))
  );
  if (parent !== null) {
    return parent + generation;
  }
  return (
    latest(
      partnersOf(snapshot, personId).map((link) =>
        link.partnerId === null ? null : bornBy(snapshot, link.partnerId)
      )
    ) ??
    latest(siblingsOf(snapshot, personId).map((id) => bornBy(snapshot, id)))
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
  if (person?.isLiving === false || deathOf(snapshot, personId)) {
    return "deceased";
  }
  const aLifetimeAgo = todayJdn - PRESUMED_LIFESPAN_YEARS * DAYS_PER_YEAR;
  const earliest = birthSpanOf(snapshot, personId)?.min;
  if (earliest !== undefined && earliest >= aLifetimeAgo) {
    return "presumed-living";
  }
  const born =
    bornBy(snapshot, personId) ?? birthByRelatives(snapshot, personId);
  if (born === null) {
    return "unknown";
  }
  return born < aLifetimeAgo ? "presumed-deceased" : "presumed-living";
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
