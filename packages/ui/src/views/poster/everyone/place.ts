import type { Item, Tie } from "./order";

/*
 * Where in its row everything stands: parents over their children and lines
 * as straight as the neighbours allow.
 */

/**
 * The places nearest to what each item of a row wishes (`wish`, weighted),
 * kept in order and `gaps` apart: neighbours that would overlap share the
 * middle of their wishes.
 */
const spread = (
  row: readonly Item[],
  wish: readonly number[],
  weight: readonly number[],
  gaps: readonly number[]
): void => {
  const offsets: number[] = [];
  let offset = 0;
  const blocks: { sum: number; weight: number; count: number }[] = [];
  for (const index of row.keys()) {
    const before = row[index - 1];
    if (before) {
      offset += before.width + (gaps[index] ?? 0);
    }
    offsets.push(offset);
    const own = weight[index] ?? 1;
    let block = {
      count: 1,
      sum: ((wish[index] ?? 0) - offset) * own,
      weight: own,
    };
    for (
      let last = blocks.at(-1);
      last && last.sum / last.weight > block.sum / block.weight;
      last = blocks.at(-1)
    ) {
      blocks.pop();
      block = {
        count: block.count + last.count,
        sum: block.sum + last.sum,
        weight: block.weight + last.weight,
      };
    }
    blocks.push(block);
  }
  let at = 0;
  for (const block of blocks) {
    for (let step = 0; step < block.count; step += 1) {
      const item = row[at];
      if (item) {
        item.x = block.sum / block.weight + (offsets[at] ?? 0);
      }
      at += 1;
    }
  }
};

/** A row from left to right, and what each item keeps from the one before it. */
interface Row {
  items: readonly Item[];
  gaps: readonly number[];
}

/** Where an item would stand for one of its lines to be straight. */
const straightFor = (item: Item, tie: Tie): number =>
  tie.upper === item
    ? tie.lower.x + tie.lowerAt - tie.upperAt
    : tie.upper.x + tie.upperAt - tie.lowerAt;

const ROUNDS = 260;
/** An item without lines holds its place this weakly. */
const LEAST_WEIGHT = 0.01;

/** Lines this close to straight are made straight where there is room, in mm. */
const NEARLY = 10;
const SNAPS = 8;

/** How much of an item's lines would be straight with it at `x`. */
const straight = (item: Item, x: number): number => {
  let sum = 0;
  for (const tie of [...item.ups, ...item.downs]) {
    if (Math.abs(straightFor(item, tie) - x) < 0.01) {
      sum += tie.weight;
    }
  }
  return sum;
};

/** Moves items a little where that makes one more of their lines straight. */
const straighten = (rows: readonly Row[]): void => {
  for (let round = 0; round < SNAPS; round += 1) {
    for (const row of round % 2 === 0 ? rows : rows.toReversed()) {
      for (const [index, item] of row.items.entries()) {
        const left = row.items[index - 1];
        const right = row.items[index + 1];
        const least = left
          ? left.x + left.width + (row.gaps[index] ?? 0)
          : Number.NEGATIVE_INFINITY;
        const most = right
          ? right.x - item.width - (row.gaps[index + 1] ?? 0)
          : Number.POSITIVE_INFINITY;
        let best = straight(item, item.x);
        for (const tie of [...item.ups, ...item.downs]) {
          const x = straightFor(item, tie);
          if (Math.abs(x - item.x) < NEARLY && x >= least && x <= most) {
            const now = straight(item, x);
            if (now > best) {
              best = now;
              item.x = x;
            }
          }
        }
      }
    }
  }
};

/** Gives every item of the rows its place, the leftmost at 0. */
export const placeItems = <T extends Item>(
  rows: readonly (readonly T[])[],
  gap: (left: T, right: T) => number
): void => {
  const spaced = rows.map((items): Row => ({
    gaps: items.map((item, index) => {
      const before = items[index - 1];
      return before ? gap(before, item) : 0;
    }),
    items,
  }));
  for (const row of rows) {
    let x = 0;
    for (const item of row) {
      item.x = x;
      x += item.width + 1;
    }
  }
  for (let round = 0; round < ROUNDS; round += 1) {
    for (const row of round % 2 === 0 ? spaced : spaced.toReversed()) {
      const wish: number[] = [];
      const weights: number[] = [];
      for (const item of row.items) {
        let sum = item.x * LEAST_WEIGHT;
        let weight = LEAST_WEIGHT;
        for (const tie of item.ups) {
          sum += straightFor(item, tie) * tie.weight;
          weight += tie.weight;
        }
        for (const tie of item.downs) {
          sum += straightFor(item, tie) * tie.weight;
          weight += tie.weight;
        }
        wish.push(sum / weight);
        weights.push(weight);
      }
      spread(row.items, wish, weights, row.gaps);
    }
  }
  straighten(spaced);
  let left = Number.POSITIVE_INFINITY;
  for (const item of rows.flat()) {
    left = Math.min(left, item.x);
  }
  for (const item of rows.flat()) {
    item.x -= left;
  }
};
