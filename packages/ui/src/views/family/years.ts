import {
  birthOf,
  childrenOf,
  deathOf,
  eventsOfPerson,
  fromCanonical,
  isTreatedAsLiving,
  isWideDate,
  principalEvent,
} from "@urahn/core";
import type { LifeEvent, TreeSnapshot } from "@urahn/core";

import { chronoKey } from "../person/timeline";

/*
 * From when to when somebody lived, as far as the entries say: the one
 * answer every lens gives (the bars of the time, the map of a year, who is
 * pale in the tree). A sum of what is recorded, never a claim of its own.
 */

const YEAR_DAYS = 365.2425;
/** The Julian Day Number of the first day of the year 0. */
const YEAR_ZERO = 1_721_060;
const DAY_MS = 86_400_000;
/** The unix epoch, in years. */
const EPOCH = 1970;

/** Today, in years: 2026.5 is the middle of 2026. */
export const today = (): number => EPOCH + Date.now() / DAY_MS / YEAR_DAYS;

/** The moment of an event, in years; `null` where its date names no year. */
export const momentOf = (event: LifeEvent | undefined): number | null => {
  if (!event?.dateValue || isWideDate(fromCanonical(event.dateValue))) {
    return null;
  }
  const jdn = chronoKey(event);
  return jdn === null ? null : (jdn - YEAR_ZERO) / YEAR_DAYS;
};

export interface Years {
  from: number;
  to: number;
  /** Whether the entries name the beginning: a birth or a baptism. */
  born: boolean;
  /** Whether the life is known to end there, or goes on to this day. */
  ends: boolean;
}

/** The first and the last moment the entries place somebody at. */
const seenOf = (
  snapshot: TreeSnapshot,
  personId: string
): { first: number; last: number } | null => {
  let first = Number.POSITIVE_INFINITY;
  let last = Number.NEGATIVE_INFINITY;
  const note = (event: LifeEvent | undefined): void => {
    const at = event?.isNegated ? null : momentOf(event);
    if (at !== null) {
      first = Math.min(first, at);
      last = Math.max(last, at);
    }
  };
  for (const { event, role } of eventsOfPerson(snapshot, personId)) {
    if (role === "principal") {
      note(event);
    }
  }
  for (const { childId, relation } of childrenOf(snapshot, personId)) {
    if (relation === "biological" || relation === "unknown") {
      note(birthOf(snapshot, childId));
    }
  }
  return first <= last ? { first, last } : null;
};

/** The years of a person; `null` when nothing dates them. */
export const yearsOf = (
  snapshot: TreeSnapshot,
  personId: string,
  now = today()
): Years | null => {
  const seen = seenOf(snapshot, personId);
  if (!seen) {
    return null;
  }
  const birth =
    momentOf(birthOf(snapshot, personId)) ??
    momentOf(principalEvent(snapshot, personId, ["baptism"]));
  const death = momentOf(deathOf(snapshot, personId));
  const living = death === null && isTreatedAsLiving(snapshot, personId);
  const from = birth ?? seen.first;
  const to = death ?? (living ? now : seen.last);
  return {
    born: birth !== null,
    ends: death !== null || living,
    from,
    to: Math.max(from, to),
  };
};

/** Whether somebody lived in a year, as far as the entries say. */
export const livedIn = (years: Years | undefined, year: number): boolean =>
  years !== undefined &&
  Math.floor(years.from) <= year &&
  Math.floor(years.to) >= year;

export interface Span {
  from: number;
  to: number;
}

/** The whole years the lives cover; `null` when there are none. */
export const spanOf = (lives: Iterable<Span>): Span | null => {
  let from = Number.POSITIVE_INFINITY;
  let to = Number.NEGATIVE_INFINITY;
  for (const life of lives) {
    from = Math.min(from, life.from);
    to = Math.max(to, life.to);
  }
  return to > from ? { from: Math.floor(from), to: Math.floor(to) } : null;
};

/** How many are alive over the span, in `steps` equal parts of it. */
export const livingCurve = (
  lives: readonly Span[],
  { from, to }: Span,
  steps: number
): number[] =>
  Array.from({ length: steps + 1 }, (_unused, step) => {
    const year = from + ((to - from) * step) / steps;
    let count = 0;
    for (const life of lives) {
      if (life.from <= year && life.to >= year) {
        count += 1;
      }
    }
    return count;
  });
