import type { EventType, FamilyType } from "../schema";
import type { LifeEvent, TreeSnapshot } from "./types";

/*
 * When a union began and when it ended (D-113). Both are events of the
 * family, as in GEDCOM, so they keep their sources and their differing
 * values; these are the rules by which one of them stands for the start
 * and one for the end, the same everywhere.
 */

/** What begins a union, the formal beginning first. */
export const UNION_START_TYPES: readonly EventType[] = [
  "marriage",
  "partnership",
];

/** What ends a union while both live, the legal end before the parting. */
export const UNION_END_TYPES: readonly EventType[] = [
  "divorce",
  "annulment",
  "separation",
];

const EMPTY: readonly never[] = [];

/**
 * The event of a family that stands for one of the kinds: the first kind
 * that occurs, the preferred one among several, else the earliest.
 */
const unionEvent = (
  snapshot: TreeSnapshot,
  familyId: string,
  types: readonly EventType[]
): LifeEvent | undefined => {
  let best: LifeEvent | undefined;
  let bestRank = Number.POSITIVE_INFINITY;
  for (const event of snapshot.eventsByFamily.get(familyId) ?? EMPTY) {
    const rank = types.indexOf(event.type);
    if (rank === -1 || event.isNegated) {
      continue;
    }
    const earlier =
      (event.dateSortMin ?? Number.MAX_SAFE_INTEGER) <
      (best?.dateSortMin ?? Number.MAX_SAFE_INTEGER);
    const better =
      rank < bestRank ||
      (rank === bestRank &&
        (event.isPrimary === best?.isPrimary
          ? earlier
          : event.isPrimary && !best?.isPrimary));
    if (better) {
      best = event;
      bestRank = rank;
    }
  }
  return best;
};

/** The event a union began with: its marriage, else its beginning. */
export const unionStartOf = (
  snapshot: TreeSnapshot,
  familyId: string
): LifeEvent | undefined => unionEvent(snapshot, familyId, UNION_START_TYPES);

/** The event a union ended with while both lived, if one is recorded. */
export const unionEndOf = (
  snapshot: TreeSnapshot,
  familyId: string
): LifeEvent | undefined => unionEvent(snapshot, familyId, UNION_END_TYPES);

/**
 * The kinds a new start and end of a union get: a married couple marries
 * and divorces, any other couple comes together and separates.
 */
export const unionTypesOf = (
  type: FamilyType
): { start: EventType; end: EventType } =>
  type === "marriage" || type === "civil_union"
    ? { end: "divorce", start: "marriage" }
    : { end: "separation", start: "partnership" };
