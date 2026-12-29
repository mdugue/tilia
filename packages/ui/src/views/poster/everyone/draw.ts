import type { Anchor, JoinLine, Point } from "../joins";
import type { Hop } from "./hops";
import type { KinUnion } from "./kin";
import { asideOf, headIn, leftOf, nearerOf, RAIL } from "./standing";
import type { PlacedPair, Standing, Widths } from "./standing";
import { tracksOf } from "./tracks";
import type { Bar } from "./tracks";

/*
 * From places in rows to boxes and lines on the sheet.
 */

export interface NetBox {
  id: string;
  /** The middle of whose box it is, from its left edge. */
  head: number;
  x: number;
  y: number;
  rank: number;
}

/** A line from a couple to one child, or between two partners. */
interface NetLine extends Omit<JoinLine, "dashed" | "hue"> {
  /** To a child who was born to neither of the two. */
  loose: boolean;
  /** The box whose family it belongs to, for its colour. */
  of: string | null;
}

interface NetCouple {
  at: Anchor;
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

/** The measures of the boxes and the room around them, in mm. */
export interface Sizes extends Widths {
  heightOf: (boxId: string) => number;
  /** Room between two generations, at least. */
  rowGap: number;
}

/** Between the boxes of a pile. */
const PILE_GAP = 4;
/** A couple's line runs this far under the top of their boxes. */
const COUPLE_LINE = 8.5;
/** Partners who are not neighbours are joined this far under their row, or under the line of others. */
const UNDER = 5;

/** The top of a row, and the foot of its highest box. */
interface Row {
  top: number;
  foot: number;
}

/** Where the line between two partners runs. */
const levelOf = ({ top, foot }: Row, { lane }: PlacedPair): number =>
  lane === null ? top + COUPLE_LINE : foot + (lane + 1) * UNDER;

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
    const level: Row = { foot: top + height, top };
    levels.push(level);
    // The lines to children begin under those that join partners.
    const clear = Math.max(
      level.foot,
      ...row.flatMap((item) => item.pairs.map((pair) => levelOf(level, pair)))
    );
    top =
      clear +
      tracksOf(
        bars.filter((bar) => bar.rank === rank),
        clear,
        rowGap - (clear - level.foot)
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
  pair: PlacedPair,
  row: Row,
  { heightOf, widthOf }: Sizes
): { line: NetLine; couple: NetCouple } => {
  const { first, second } = pair;
  const [left, right] = [first, second]
    .map((id) => ({
      foot: row.top + heightOf(id),
      head: item.x + headIn(item, id),
      id,
      x: item.x + leftOf(item, id),
    }))
    .toSorted((a, b) => a.x - b.x);
  const start = left ?? { foot: row.top, head: item.x, id: first, x: item.x };
  const end = right ?? start;
  const level = levelOf(row, pair);
  const { lane } = pair;
  const from =
    lane === null ? start.x + widthOf(start.id) : start.head + asideOf(lane);
  const to = lane === null ? end.x : end.head - asideOf(lane);
  const points: Point[] =
    lane === null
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
    couple: {
      at: { boxes: [first, second] },
      first,
      second,
      x: (from + to) / 2,
      y: level,
    },
    line: {
      from: { boxes: [start.id] },
      id: `${first}+${second}`,
      loose: false,
      of: first,
      points,
      rail: false,
      to: end.id,
    },
  };
};

/** Where the line to a couple's children begins. */
const startOf = (
  { upper, upperAt }: Hop,
  union: number,
  parent: string,
  row: Row,
  heightOf: Sizes["heightOf"]
): { at: Point; from: Anchor } => {
  const x = upper.x + upperAt;
  const pair = upper.pairs.find((entry) => entry.union === union);
  if (!pair) {
    return {
      at: [x, row.top + heightOf(parent)],
      from: { boxes: [parent] },
    };
  }
  return {
    at: [x, levelOf(row, pair)],
    from: {
      boxes:
        pair.lane === null
          ? [pair.first, pair.second]
          : [nearerOf(upper, pair)],
    },
  };
};

/** The steps of a line from the couple down to `last`. */
const stepsTo = (last: Hop): Hop[] => {
  const steps: Hop[] = [];
  for (let step: Hop | null = last; step; step = step.before) {
    steps.unshift(step);
  }
  return steps;
};

/** The first and the last of a couple's children, from the left. */
const outermost = (
  hops: readonly Hop[],
  union: number,
  childId: string
): readonly [string, string] => {
  const children = hops
    .flatMap(({ ends, lower, lowerAt }) =>
      ends
        .filter((end) => end.union === union)
        .map((end) => ({ id: end.childId, x: lower.x + lowerAt }))
    )
    .toSorted((a, b) => a.x - b.x);
  return [children[0]?.id ?? childId, children.at(-1)?.id ?? childId];
};

/** Everything of one family where it is drawn. */
export const drawNet = (
  rows: readonly (readonly Standing[])[],
  { hops, bars }: { hops: readonly Hop[]; bars: readonly Bar[] },
  unions: readonly KinUnion[],
  sizes: Sizes
): Net => {
  const { heightOf, widthOf } = sizes;
  const levels = levelled(rows, bars, sizes);
  const rowOf = ({ rank }: Standing): Row =>
    levels[rank] ?? { foot: 0, top: 0 };
  const boxes: NetBox[] = [];
  const lines: NetLine[] = [];
  const couples: NetCouple[] = [];
  const topOf = new Map<string, number>();
  for (const item of rows.flat()) {
    const row = rowOf(item);
    let y = row.top;
    for (const [index, id] of item.boxes.entries()) {
      const left = item.at[index] ?? 0;
      boxes.push({
        head: (item.heads[index] ?? 0) - left,
        id,
        rank: item.rank,
        x: item.x + left,
        y,
      });
      topOf.set(id, y);
      if (item.pile) {
        y += heightOf(id) + PILE_GAP;
      }
    }
    for (const pair of item.pairs) {
      const { line, couple } = coupleLine(item, pair, row, sizes);
      lines.push(line);
      couples.push(couple);
    }
  }
  for (const hop of hops) {
    const steps = stepsTo(hop);
    const [first = hop] = steps;
    for (const { childId, loose, union } of hop.ends) {
      const [parent] = unions[union]?.parents ?? [];
      const start =
        parent === undefined
          ? null
          : startOf(first, union, parent, rowOf(first.upper), heightOf);
      const points: Point[] = start ? [start.at] : [];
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
      lines.push({
        // Brothers and sisters without a parent hang from the middle between them.
        from: start?.from ?? { boxes: outermost(hops, union, childId) },
        id: `${union}:${childId}`,
        loose,
        of: parent ?? null,
        points: tidy(points),
        rail: hop.lower.pile,
        to: childId,
      });
    }
  }
  return {
    boxes,
    couples,
    height: Math.max(0, ...boxes.map(({ id, y }) => y + heightOf(id))),
    lines,
    width: Math.max(0, ...boxes.map(({ id, x }) => x + widthOf(id))),
  };
};
