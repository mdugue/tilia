import type { Tie } from "./order";

/*
 * Between two rows every family's line runs across at a height of its own,
 * so lines of different families never lie on each other.
 */

/** The stretch of a family's line that runs across between two rows. */
export interface Bar {
  rank: number;
  hops: Tie[];
  /** Set by `tracksOf`. */
  y: number;
}

/** Room between two lines that run across side by side, in mm. */
const TRACK = 4;
/** Room between a row and the first line across, in mm. */
const CLEAR = 7;
/** Two lines down closer than this would look like one. */
const TOUCH = 2;
/** What it costs where two lines would lie on each other. */
const OVERLAP = 100;

interface Span {
  bar: Bar;
  from: number;
  to: number;
  source: number;
  targets: number[];
}

const spanOf = (bar: Bar): Span => {
  const targets = bar.hops.map(({ lower, lowerAt }) => lower.x + lowerAt);
  const [first] = bar.hops;
  const source = first ? first.upper.x + first.upperAt : 0;
  return {
    bar,
    from: Math.min(source, ...targets),
    source,
    targets,
    to: Math.max(source, ...targets),
  };
};

const isIn = (x: number, { from, to }: Span) => x > from && x < to;

/** What it costs to run `high` above `low`: crossings, and lines on each other. */
const costOf = (high: Span, low: Span): number => {
  let cost = isIn(low.source, high) ? 1 : 0;
  for (const target of high.targets) {
    if (isIn(target, low)) {
      cost += 1;
    }
    if (Math.abs(target - low.source) < TOUCH) {
      cost += OVERLAP;
    }
  }
  return cost;
};

/** Which of two lines should run higher, and what that saves. */
interface Wish {
  high: Span;
  low: Span;
  gain: number;
}

/**
 * What runs below each line. The wishes that save most come first; one that
 * would close a ring with those before it is given up.
 */
const withoutRings = (wishes: readonly Wish[]): Map<Span, Set<Span>> => {
  const below = new Map<Span, Set<Span>>();
  const isBelow = (low: Span, high: Span): boolean => {
    const seen = new Set([high]);
    for (const span of seen) {
      for (const next of below.get(span) ?? []) {
        if (next === low) {
          return true;
        }
        seen.add(next);
      }
    }
    return false;
  };
  for (const { high, low } of wishes.toSorted((a, b) => b.gain - a.gain)) {
    if (!isBelow(high, low)) {
      below.set(high, (below.get(high) ?? new Set()).add(low));
    }
  }
  return below;
};

/**
 * Gives each bar between two rows its height, from `top` on, and returns
 * how much room they need: `least`, or more where many run side by side.
 */
export const tracksOf = (
  bars: readonly Bar[],
  top: number,
  least: number
): number => {
  const spans = bars.map(spanOf).toSorted((a, b) => a.from - b.from);
  const wishes: Wish[] = [];
  const together = new Map<Span, Span>();
  const root = (span: Span): Span => {
    let at = span;
    for (let next = together.get(at); next; next = together.get(at)) {
      at = next;
    }
    return at;
  };
  for (const [index, a] of spans.entries()) {
    for (let at = index + 1; at < spans.length; at += 1) {
      const b = spans[at];
      if (!b || b.from > a.to + TOUCH) {
        break;
      }
      const aHigh = costOf(a, b);
      const bHigh = costOf(b, a);
      const [high, low] = aHigh <= bHigh ? [a, b] : [b, a];
      wishes.push({ gain: Math.abs(aHigh - bHigh), high, low });
      if (root(a) !== root(b)) {
        together.set(root(b), root(a));
      }
    }
  }
  // The deepest chain below each decides its height.
  const below = withoutRings(wishes);
  const depth = new Map<Span, number>();
  const depthOf = (span: Span): number => {
    let deepest = depth.get(span);
    if (deepest === undefined) {
      deepest = Math.max(
        0,
        ...[...(below.get(span) ?? [])].map((low) => depthOf(low) + 1)
      );
      depth.set(span, deepest);
    }
    return deepest;
  };
  const most = new Map<Span, number>();
  for (const span of spans) {
    const lead = root(span);
    most.set(lead, Math.max(most.get(lead) ?? 0, depthOf(span)));
  }
  const tracks = Math.max(0, ...most.values());
  const room = Math.max(least, 2 * CLEAR + tracks * TRACK);
  for (const span of spans) {
    const count = most.get(root(span)) ?? 0;
    const step = Math.min(TRACK * 1.5, (room - 2 * CLEAR) / Math.max(count, 1));
    const middle = top + room / 2;
    span.bar.y = middle + (count / 2 - depthOf(span)) * step;
  }
  return room;
};
