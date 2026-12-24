import { kilometres } from "@urahn/core";

import { arcBetween, pointOnArc, toGeo, toWorld } from "./camera";
import type { GeoPoint } from "./camera";

/*
 * A journey as something that takes time: a rest at every stop, a way
 * between two. Everything a moment shows follows from its second alone.
 */

/** Rest at a stop, long enough to read what happened there. */
const REST = 1.7;
/** The shortest way, and what a long one adds up to. */
const WAY = 1.1;
const WAY_MORE = 1.5;
/** A way this long takes the longest. */
const FAR_KM = 5000;
/** The view turns to the next way this long before it begins. */
export const TURN = 0.8;

/** One of those who travel goes from one place to another. */
export interface PlayWay {
  /** Which of the travellers. */
  who: number;
  from: GeoPoint;
}

export interface PlayStep<Visit> {
  visit: Visit;
  spot: GeoPoint;
  /** Who is there. */
  who: readonly number[];
  /** The ways that lead here; none for those who were here already. */
  ways: readonly PlayWay[];
  /** When the ways here begin, and when they end, in seconds. */
  leaves: number;
  arrives: number;
}

export interface JourneyPlan<Visit> {
  steps: PlayStep<Visit>[];
  duration: number;
}

const isSame = (a: GeoPoint, b: GeoPoint): boolean =>
  a.lat === b.lat && a.lng === b.lng;

const wayTime = (from: GeoPoint, to: GeoPoint): number =>
  WAY + WAY_MORE * Math.sqrt(Math.min(1, kilometres(from, to) / FAR_KM));

/** Lays the visits of one life, or of two that meet, out in time. */
export const planJourney = <Visit>(
  visits: readonly {
    visit: Visit;
    spot: GeoPoint;
    who?: readonly number[];
  }[]
): JourneyPlan<Visit> => {
  const steps: PlayStep<Visit>[] = [];
  const last = new Map<number, GeoPoint>();
  let time = 0;
  for (const { visit, spot, who = [0] } of visits) {
    const ways = who.flatMap((one): PlayWay[] => {
      const from = last.get(one);
      return from && !isSame(from, spot) ? [{ from, who: one }] : [];
    });
    const longest = Math.max(0, ...ways.map(({ from }) => wayTime(from, spot)));
    const arrives = time + longest;
    steps.push({ arrives, leaves: time, spot, visit, ways, who });
    time = arrives + REST;
    for (const one of who) {
      last.set(one, spot);
    }
  }
  return { duration: time, steps };
};

/** The length of all ways together, in kilometres. */
export const lengthOf = ({ steps }: JourneyPlan<unknown>): number => {
  let sum = 0;
  for (const { ways, spot } of steps) {
    for (const { from } of ways) {
      sum += kilometres(from, spot);
    }
  }
  return sum;
};

export interface JourneyMoment {
  /** The step the traveller is at, or on the way to. */
  index: number;
  /** How much of the way there is done; 1 at the stop. */
  along: number;
}

export const momentAt = (
  { steps }: JourneyPlan<unknown>,
  time: number
): JourneyMoment => {
  const index = Math.max(
    0,
    steps.findLastIndex((step) => step.leaves <= time)
  );
  const step = steps[index];
  if (!step || step.ways.length === 0) {
    return { along: 1, index };
  }
  const share = (time - step.leaves) / (step.arrives - step.leaves);
  return { along: Math.min(1, Math.max(0, share)), index };
};

/** Slow off, slow in, like somebody who leaves and arrives. */
export const eased = (share: number): number =>
  share < 0.5 ? 2 * share * share : 1 - (2 - 2 * share) ** 2 / 2;

/** A point on the arc between two places, as the lines are drawn. */
export const spotBetween = (
  from: GeoPoint,
  to: GeoPoint,
  share: number
): GeoPoint => toGeo(pointOnArc(arcBetween(toWorld(from), toWorld(to)), share));

/**
 * Where one of the travellers is; `null` before their first place is
 * reached. With `still` nobody moves, they are at the next place at once.
 */
export const spotAt = (
  plan: JourneyPlan<unknown>,
  time: number,
  who = 0,
  still = false
): GeoPoint | null => {
  const { index, along } = momentAt(plan, time);
  const step = plan.steps[index];
  const way = step?.ways.find((one) => one.who === who);
  if (step && way && along < 1 && !still) {
    return spotBetween(way.from, step.spot, eased(along));
  }
  const before = plan.steps
    .slice(0, index + 1)
    .findLast((one) => one.who.includes(who));
  return before?.spot ?? null;
};

/**
 * What the view shows at a moment: both ends of the way that is on, or that
 * begins next. `null` when there is no way at all.
 */
export const shotAt = (
  { steps }: JourneyPlan<unknown>,
  time: number
): { key: number; points: readonly GeoPoint[] } | null => {
  let shot: { key: number; points: readonly GeoPoint[] } | null = null;
  for (const [key, { leaves, spot, ways }] of steps.entries()) {
    if (ways.length > 0 && (shot === null || leaves - TURN <= time)) {
      shot = { key, points: [...ways.map(({ from }) => from), spot] };
    }
  }
  return shot;
};
