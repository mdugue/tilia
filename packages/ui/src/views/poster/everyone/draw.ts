import type { Hop } from "./hops";
import type { KinUnion } from "./kin";
import { ASIDE, leftOf, nextTo, RAIL } from "./standing";
import type { Pair, Standing } from "./standing";
import { tracksOf } from "./tracks";
import type { Bar } from "./tracks";

/*
 * From places in rows to boxes and lines on the sheet.
 */

export type Point = [number, number];

export interface NetBox {
  id: string;
  x: number;
  y: number;
  rank: number;
}

/** A line from a couple to one child, or between two partners. */
export interface NetLine {
  points: Point[];
  /** To a child who was born to neither of the two. */
  loose: boolean;
  /** The box whose family it belongs to, for its colour. */
  of: string | null;
}

export interface NetCouple {
  first: string;
  second: string;
  x: number;
  y: number;
}

/** One connected family. */
export interface Net {
  boxes: NetBox[];
  lines: NetLine[];
  couples: NetCouple[];
  width: number;
  height: number;
}

interface Sizes {
  boxWidth: number;
  heightOf: (boxId: string) => number;
  rowGap: number;
}

/** Between the boxes of a pile. */
const PILE_GAP = 4;
/** A couple's line runs this far under the top of their boxes. */
const COUPLE_LINE = 8.5;
/** Partners who are not neighbours are joined this far under their row. */
const UNDER = 5;

/** The top of a row, and the level under it where partners who are not neighbours are joined. */
interface Row {
  top: number;
  under: number;
}

const itemHeight = (
  { boxes, pile }: Standing,
  heightOf: Sizes["heightOf"]
): number =>
  pile
    ? boxes.reduce((sum, id) => sum + heightOf(id) + PILE_GAP, -PILE_GAP)
    : Math.max(0, ...boxes.map(heightOf));

/** Rows from the top, each as high as its highest box or pile. */
const levelled = (
  rows: readonly (readonly Standing[])[],
  bars: readonly Bar[],
  { heightOf, rowGap }: Sizes
): Row[] => {
  const levels: Row[] = [];
  let top = 0;
  for (const [rank, row] of rows.entries()) {
    const height = Math.max(
      0,
      ...row.map((item) => itemHeight(item, heightOf))
    );
    const joinedUnder = row.some((item) =>
      item.pairs.some((pair) => !nextTo(item, pair))
    );
    const lift = joinedUnder ? UNDER : 0;
    const foot = top + height + lift;
    levels.push({ top, under: top + height + UNDER });
    top =
      foot +
      tracksOf(
        bars.filter((bar) => bar.rank === rank),
        foot,
        rowGap - lift
      );
  }
  return levels;
};

const isSame = (a: number, b: number) => Math.abs(a - b) < 0.01;

/** The points without those a straight line passes anyway. */
const tidy = (points: readonly Point[]): Point[] => {
  const kept: Point[] = [];
  for (const point of points) {
    const last = kept.at(-1);
    const before = kept.at(-2);
    if (last && isSame(last[0], point[0]) && isSame(last[1], point[1])) {
      continue;
    }
    const goesOn =
      last &&
      before &&
      [0, 1].some(
        (axis) =>
          isSame(before[axis] ?? 0, last[axis] ?? 0) &&
          isSame(last[axis] ?? 0, point[axis] ?? 0)
      );
    if (goesOn) {
      kept.pop();
    }
    kept.push(point);
  }
  return kept;
};

/** The line between two partners, and where the year they married stands. */
const coupleLine = (
  item: Standing,
  pair: Pair,
  { top, under }: Row,
  { boxWidth, heightOf }: Sizes
): { line: NetLine; couple: NetCouple } => {
  const { first, second } = pair;
  const [left, right] = [first, second]
    .map((id) => ({ foot: top + heightOf(id), x: item.x + leftOf(item, id) }))
    .toSorted((a, b) => a.x - b.x);
  const start = left ?? { foot: top, x: item.x };
  const end = right ?? start;
  const beside = nextTo(item, pair);
  const level = beside ? top + COUPLE_LINE : under;
  const from = start.x + (beside ? boxWidth : boxWidth / 2 + ASIDE);
  const to = end.x + (beside ? 0 : boxWidth / 2 - ASIDE);
  const points: Point[] = beside
    ? [
        [from, level],
        [to, level],
      ]
    : [
        [from, start.foot],
        [from, level],
        [to, level],
        [to, end.foot],
      ];
  return {
    couple: { first, second, x: (from + to) / 2, y: level },
    line: { loose: false, of: first, points },
  };
};

/** Where the line to a couple's children begins. */
const startOf = (
  { upper, upperAt }: Hop,
  union: number,
  parent: string,
  { top, under }: Row,
  heightOf: Sizes["heightOf"]
): Point => {
  const x = upper.x + upperAt;
  const pair = upper.pairs.find((entry) => entry.union === union);
  if (!pair) {
    return [x, top + heightOf(parent)];
  }
  return [x, nextTo(upper, pair) ? top + COUPLE_LINE : under];
};

/** The steps of a line from the couple down to `last`. */
const stepsTo = (last: Hop): Hop[] => {
  const steps: Hop[] = [];
  for (let step: Hop | null = last; step; step = step.before) {
    steps.unshift(step);
  }
  return steps;
};

/** Everything of one family where it is drawn. */
export const drawNet = (
  rows: readonly (readonly Standing[])[],
  { hops, bars }: { hops: readonly Hop[]; bars: readonly Bar[] },
  unions: readonly KinUnion[],
  sizes: Sizes
): Net => {
  const { boxWidth, heightOf } = sizes;
  const levels = levelled(rows, bars, sizes);
  const levelOf = ({ rank }: Standing): Row =>
    levels[rank] ?? { top: 0, under: 0 };
  const boxes: NetBox[] = [];
  const lines: NetLine[] = [];
  const couples: NetCouple[] = [];
  const topOf = new Map<string, number>();
  for (const item of rows.flat()) {
    const level = levelOf(item);
    let y = level.top;
    for (const [index, id] of item.boxes.entries()) {
      boxes.push({ id, rank: item.rank, x: item.x + (item.at[index] ?? 0), y });
      topOf.set(id, y);
      if (item.pile) {
        y += heightOf(id) + PILE_GAP;
      }
    }
    for (const pair of item.pairs) {
      const { line, couple } = coupleLine(item, pair, level, sizes);
      lines.push(line);
      couples.push(couple);
    }
  }
  for (const hop of hops) {
    const steps = stepsTo(hop);
    const [first = hop] = steps;
    for (const { childId, loose, union } of hop.ends) {
      const [parent] = unions[union]?.parents ?? [];
      const points: Point[] =
        parent === undefined
          ? []
          : [startOf(first, union, parent, levelOf(first.upper), heightOf)];
      for (const { upper, upperAt, lower, lowerAt, bar } of steps) {
        points.push([upper.x + upperAt, bar.y], [lower.x + lowerAt, bar.y]);
      }
      const x = hop.lower.x + hop.lowerAt;
      const top = topOf.get(childId) ?? 0;
      if (hop.lower.pile) {
        const level = top + COUPLE_LINE;
        points.push([x, level], [hop.lower.x + RAIL, level]);
      } else {
        points.push([x, top]);
      }
      lines.push({ loose, of: parent ?? null, points: tidy(points) });
    }
  }
  return {
    boxes,
    couples,
    height: Math.max(0, ...boxes.map(({ id, y }) => y + heightOf(id))),
    lines,
    width: Math.max(0, ...boxes.map(({ x }) => x + boxWidth)),
  };
};
