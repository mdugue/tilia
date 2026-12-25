import {
  birthOf,
  childrenOf,
  deathOf,
  eventsOfPerson,
  fromCanonical,
  isBiological,
  isTreatedAsLiving,
  isWideDate,
  momentOfJdn,
  principalEvent,
  todayAsJdn,
} from "@urahn/core";
import type { HistoricalDate, LifeEvent, TreeSnapshot } from "@urahn/core";

import type { Playhead } from "../../lib/playhead";
import { chronoKey } from "../person/timeline";

/*
 * From when to when somebody lived, as far as the entries say: the one
 * answer every lens gives (the bars of the time, the map of a year, who is
 * pale in the tree). A sum of what is recorded, never a claim of its own.
 */

/** Today, in years: 2026.5 is the middle of 2026. */
export const today = (): number => momentOfJdn(todayAsJdn());

const dateOf = (event: LifeEvent | undefined): HistoricalDate | null =>
  event?.dateValue && !event.isNegated ? fromCanonical(event.dateValue) : null;

const readAt = (event: LifeEvent): number | null => {
  const jdn = chronoKey(event);
  return jdn === null ? null : momentOfJdn(jdn);
};

/** "Before", "after", "until": a bound, and not when it happened. */
const isBound = (date: HistoricalDate): boolean =>
  date.kind === "before" ||
  date.kind === "after" ||
  (date.kind === "period" && !date.from);

/**
 * The moment of an event, in years; `null` where its date names no year, and
 * for one that did not happen.
 */
export const momentOf = (event: LifeEvent | undefined): number | null => {
  const date = dateOf(event);
  return !event || !date || isBound(date) || isWideDate(date)
    ? null
    : readAt(event);
};

/** Until when somebody lived at least: "died after 1900" names no year. */
const livedUntil = (death: LifeEvent | undefined): number | null =>
  death && dateOf(death)?.kind === "after" ? readAt(death) : null;

export interface Years {
  from: number;
  to: number;
  /** Whether the entries name the beginning: a birth or a baptism. */
  born: boolean;
  /** Whether the life is known to end there, or goes on to this day. */
  ends: boolean;
}

/** What places somebody: their own events, and the births of their children. */
export const eventsPlacing = (
  snapshot: TreeSnapshot,
  personId: string
): LifeEvent[] => [
  ...eventsOfPerson(snapshot, personId).flatMap(({ event, role }) =>
    role === "principal" ? [event] : []
  ),
  ...childrenOf(snapshot, personId).flatMap(({ childId, relation }) =>
    isBiological(relation) ? (birthOf(snapshot, childId) ?? []) : []
  ),
];

/** The first and the last moment the entries place somebody at. */
const seenOf = (
  snapshot: TreeSnapshot,
  personId: string
): { first: number; last: number } | null => {
  let first = Number.POSITIVE_INFINITY;
  let last = Number.NEGATIVE_INFINITY;
  for (const event of eventsPlacing(snapshot, personId)) {
    const at = momentOf(event);
    if (at !== null) {
      first = Math.min(first, at);
      last = Math.max(last, at);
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
  const birth =
    momentOf(birthOf(snapshot, personId)) ??
    momentOf(principalEvent(snapshot, personId, ["baptism"]));
  const died = deathOf(snapshot, personId);
  const death = momentOf(died);
  const until = livedUntil(died);
  const living = death === null && isTreatedAsLiving(snapshot, personId);
  // The other events only matter where the beginning or the end is missing.
  const seen =
    birth !== null && (death !== null || living)
      ? null
      : seenOf(snapshot, personId);
  const from = birth ?? seen?.first ?? until;
  if (from === null || from === undefined) {
    return null;
  }
  const last = Math.max(seen?.last ?? from, until ?? from);
  const to = death ?? (living ? now : last);
  return {
    born: birth !== null,
    ends: death !== null || living,
    from,
    to: Math.max(from, to),
  };
};

export interface Span {
  from: number;
  to: number;
}

/** Whether somebody lived in a year, as far as the entries say. */
export const livedIn = (years: Span | undefined, year: number): boolean =>
  years !== undefined &&
  Math.floor(years.from) <= year &&
  Math.floor(years.to) >= year;

/** The whole years the lives cover, two at least; `null` without any. */
export const spanOf = (lives: Iterable<Span>): Span | null => {
  let from = Number.POSITIVE_INFINITY;
  let to = Number.NEGATIVE_INFINITY;
  for (const life of lives) {
    from = Math.min(from, life.from);
    to = Math.max(to, life.to);
  }
  const first = Math.floor(from);
  return to >= from
    ? { from: first, to: Math.max(first + 1, Math.floor(to)) }
    : null;
};

/** How many are alive in a year. */
export const livingAt = (lives: readonly Span[], year: number): number => {
  let count = 0;
  for (const life of lives) {
    if (livedIn(life, year)) {
      count += 1;
    }
  }
  return count;
};

/** How many are alive over the span, in `steps` equal parts of it. */
export const livingCurve = (
  lives: readonly Span[],
  { from, to }: Span,
  steps: number
): number[] =>
  Array.from({ length: steps + 1 }, (_unused, step) =>
    livingAt(lives, Math.floor(from + ((to - from) * step) / steps))
  );

/** Who is where is asked twice a year, not at every frame. */
export const halfYearOf = (playhead: Playhead): number =>
  Math.floor(playhead.now() * 2) / 2;
