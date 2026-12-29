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
export const UNION_END_TYPES = ["divorce", "annulment", "separation"] as const;
export type UnionEndType = (typeof UNION_END_TYPES)[number];

/** The wedding of a union, else what announced it. */
const WEDDING_TYPES: readonly EventType[] = [
  "marriage",
  "marriage_banns",
  "engagement",
];

const EMPTY: readonly never[] = [];

/**
 * The event of a family that stands for one of the kinds: a dated one
 * before one without a date, then the first kind that occurs, the
 * preferred one among several of it, else the earliest (a family's events
 * come in date order).
 */
const unionEvent = (
  snapshot: TreeSnapshot,
  familyId: string,
  types: readonly EventType[]
): LifeEvent | undefined => {
  let best: LifeEvent | undefined;
  let bestRank = Number.POSITIVE_INFINITY;
  for (const event of snapshot.eventsByFamily.get(familyId) ?? EMPTY) {
    const kind = types.indexOf(event.type);
    if (kind === -1 || event.isNegated) {
      continue;
    }
    const rank = (event.dateSortMin === null ? types.length : 0) + kind;
    const preferred = rank === bestRank && event.isPrimary && !best?.isPrimary;
    if (rank < bestRank || preferred) {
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

const PARTNERSHIP_TYPES: readonly EventType[] = ["partnership"];

/**
 * Since when two were a couple, where the tree says so: the beginning of
 * their partnership, also beside a wedding years later.
 */
export const partnershipOf = (
  snapshot: TreeSnapshot,
  familyId: string
): LifeEvent | undefined => unionEvent(snapshot, familyId, PARTNERSHIP_TYPES);

/**
 * The first day of a union that is known: the beginning of the partnership
 * or the wedding, whichever came first. `unionStartOf` names the event that
 * stands for the start, which is the wedding even where it came later.
 */
export const unionSinceOf = (
  snapshot: TreeSnapshot,
  familyId: string
): LifeEvent | undefined => {
  const start = unionStartOf(snapshot, familyId);
  const together = partnershipOf(snapshot, familyId);
  const isEarlier =
    (together?.dateSortMin ?? Number.POSITIVE_INFINITY) <
    (start?.dateSortMin ?? Number.POSITIVE_INFINITY);
  return isEarlier ? together : start;
};

const isEnd = (
  event: LifeEvent | undefined
): event is LifeEvent & { type: UnionEndType } =>
  event !== undefined && UNION_END_TYPES.some((type) => type === event.type);

/** The event a union ended with while both lived, if one is recorded. */
export const unionEndOf = (
  snapshot: TreeSnapshot,
  familyId: string
): (LifeEvent & { type: UnionEndType }) | undefined => {
  const event = unionEvent(snapshot, familyId, UNION_END_TYPES);
  return isEnd(event) ? event : undefined;
};

const MARRIAGE_TYPES: readonly EventType[] = ["marriage"];

/** The wedding itself, not what announced it (`marriageOf`). */
export const weddingOf = (
  snapshot: TreeSnapshot,
  familyId: string
): LifeEvent | undefined => unionEvent(snapshot, familyId, MARRIAGE_TYPES);

/** The wedding of a union: its marriage, else the banns or the engagement. */
export const marriageOf = (
  snapshot: TreeSnapshot,
  familyId: string
): LifeEvent | undefined => unionEvent(snapshot, familyId, WEDDING_TYPES);

/**
 * The kinds a new start and end of a union get: a couple not married
 * comes together and separates, any other marries and divorces (most
 * unions of unknown kind come from files that only leave out `_STAT`).
 */
export const unionTypesOf = (
  type: FamilyType
): { start: EventType; end: EventType } =>
  type === "unmarried"
    ? { end: "separation", start: "partnership" }
    : { end: "divorce", start: "marriage" };
