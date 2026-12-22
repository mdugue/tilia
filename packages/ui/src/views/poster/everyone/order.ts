/*
 * Who stands left of whom: the rows are sorted so that as few lines as
 * possible cross.
 */

/** Something that takes a place in a row: a group of boxes, a pile, a line passing by. */
export interface Item {
  rank: number;
  width: number;
  /** Left edge, set by `placeItems`. */
  x: number;
  /** Place in its row. */
  order: number;
  /** Lines to the row above and to the row below. */
  ups: Tie[];
  downs: Tie[];
  /** Turns the item's insides round, where it looks the same either way. */
  flip: (() => void) | null;
}

/** A line from one row to the next, and where it meets its two ends. */
export interface Tie {
  upper: Item;
  lower: Item;
  /** From the left edge of the item, in mm. */
  upperAt: number;
  lowerAt: number;
  /** How much it wants to be straight. */
  weight: number;
}

const upperPlace = (tie: Tie) =>
  tie.upper.order + tie.upperAt / (tie.upper.width + 1);
const lowerPlace = (tie: Tie) =>
  tie.lower.order + tie.lowerAt / (tie.lower.width + 1);

const numbered = (row: readonly Item[]) => {
  for (const [order, item] of row.entries()) {
    item.order = order;
  }
};

/** How many lines cross between a row and the next, with a tree of counts. */
const crossingsBelow = (row: readonly Item[]): number => {
  const ties = row
    .flatMap((item) => item.downs)
    .map((tie) => ({ from: upperPlace(tie), to: lowerPlace(tie) }))
    .toSorted((a, b) => a.from - b.from || a.to - b.to);
  const places = [...new Set(ties.map(({ to }) => to))].toSorted(
    (a, b) => a - b
  );
  const placeOf = new Map(places.map((place, index) => [place, index + 1]));
  const counts = new Uint32Array(places.length + 1);
  let crossings = 0;
  for (const [before, { to }] of ties.entries()) {
    const place = placeOf.get(to) ?? 1;
    let left = 0;
    for (let at = place; at > 0; at -= at & -at) {
      left += counts[at] ?? 0;
    }
    crossings += before - left;
    for (let at = place; at < counts.length; at += at & -at) {
      counts[at] = (counts[at] ?? 0) + 1;
    }
  }
  return crossings;
};

const crossingsOf = (rows: readonly (readonly Item[])[]): number => {
  let sum = 0;
  for (const row of rows) {
    sum += crossingsBelow(row);
  }
  return sum;
};

/** Crossings the lines `a` and `b` of two neighbours lose if those swap places. */
const fewerSwapped = (
  a: readonly Tie[],
  b: readonly Tie[],
  placeOf: (tie: Tie) => number
): number => {
  let fewer = 0;
  for (const left of a) {
    const place = placeOf(left);
    for (const right of b) {
      fewer += Math.sign(place - placeOf(right));
    }
  }
  return fewer;
};

const wantSwap = (left: Item, right: Item): boolean =>
  fewerSwapped(left.ups, right.ups, upperPlace) +
    fewerSwapped(left.downs, right.downs, lowerPlace) >
  0;

/** Crossings among lines of one item, which leave it at `ownAt` and end at `placeOf`. */
const crossed = (
  ties: readonly Tie[],
  ownAt: (tie: Tie) => number,
  placeOf: (tie: Tie) => number
): number => {
  let crossings = 0;
  for (const [index, a] of ties.entries()) {
    const at = ownAt(a);
    const place = placeOf(a);
    for (let other = index + 1; other < ties.length; other += 1) {
      const b = ties[other];
      if (b && (at - ownAt(b)) * (place - placeOf(b)) < 0) {
        crossings += 1;
      }
    }
  }
  return crossings;
};

/** Crossings among an item's own lines. */
const within = ({ ups, downs }: Item): number =>
  crossed(ups, (tie) => tie.lowerAt, upperPlace) +
  crossed(downs, (tie) => tie.upperAt, lowerPlace);

/** Swaps neighbours and turns items round wherever that saves a crossing. */
const settle = (rows: readonly Item[][]): void => {
  for (let better = true, round = 0; better && round < 30; round += 1) {
    better = false;
    for (const row of rows) {
      for (const item of row) {
        const before = item.flip ? within(item) : 0;
        if (item.flip && before > 0) {
          item.flip();
          if (within(item) < before) {
            better = true;
          } else {
            item.flip();
          }
        }
      }
      for (let at = 1; at < row.length; at += 1) {
        const left = row[at - 1];
        const right = row[at];
        if (left && right && wantSwap(left, right)) {
          row[at - 1] = right;
          row[at] = left;
          right.order = at - 1;
          left.order = at;
          better = true;
        }
      }
    }
  }
};

/** Sorts a row by the middle of what each item is joined to above or below. */
const sortBy = (row: Item[], up: boolean): void => {
  const wish = new Map<Item, number>();
  for (const item of row) {
    const places = up ? item.ups.map(upperPlace) : item.downs.map(lowerPlace);
    if (places.length > 0) {
      wish.set(
        item,
        places.reduce((sum, place) => sum + place, 0) / places.length
      );
    }
  }
  // Who is joined to nothing there keeps their neighbour on the left.
  let last = -1;
  for (const item of row) {
    last = wish.get(item) ?? last;
    wish.set(item, last);
  }
  row.sort((a, b) => (wish.get(a) ?? 0) - (wish.get(b) ?? 0));
  numbered(row);
};

/** Rows as a walk through the family meets them, from `start`. */
const walkedRows = (items: readonly Item[], start: Item): Item[][] => {
  const rows: Item[][] = [];
  const seen = new Set<Item>();
  const stack = [start];
  for (let item = stack.pop(); item; item = stack.pop()) {
    if (!seen.has(item)) {
      seen.add(item);
      (rows[item.rank] ??= []).push(item);
      // Reversed: the first to be visited lies on top.
      stack.push(
        ...item.downs
          .toSorted((a, b) => b.upperAt - a.upperAt)
          .map((tie) => tie.lower),
        ...item.ups
          .toSorted((a, b) => b.lowerAt - a.lowerAt)
          .map((tie) => tie.upper)
      );
    }
  }
  for (const item of items) {
    rows[item.rank] ??= [];
  }
  for (const row of rows) {
    numbered(row);
  }
  return rows;
};

const SWEEPS = 24;
/** Walks begun from this many places, fewer in a large family; the one with the fewest crossings stays. */
const MOST_STARTS = 24;
const LEAST_STARTS = 4;
const START_WORK = 12_000;

/** An order of the rows worth keeping, and who was turned round for it. */
interface Kept {
  crossings: number;
  rows: Item[][];
  flips: ReadonlySet<Item>;
}

/** Notes in the set it returns who is turned round at the moment. */
const watchFlips = (items: readonly Item[]): ReadonlySet<Item> => {
  const flipped = new Set<Item>();
  for (const item of items) {
    const { flip } = item;
    if (flip) {
      item.flip = () => {
        flip();
        if (!flipped.delete(item)) {
          flipped.add(item);
        }
      };
    }
  }
  return flipped;
};

/** Where the walks begin: at the top, and with who is joined to most. */
const startsOf = (items: readonly Item[]): Item[] => {
  const ties = ({ ups, downs }: Item) => ups.length + downs.length;
  const count = Math.round(
    Math.min(MOST_STARTS, Math.max(LEAST_STARTS, START_WORK / items.length))
  );
  const top = items.filter((item) => item.rank === 0).slice(0, count / 2);
  const busiest = items.toSorted(
    (a, b) => ties(b) - ties(a) || a.rank - b.rank
  );
  return [...new Set([...top, ...busiest])].slice(0, count);
};

/** Whether two states of the rows, and of who is turned round, are the same. */
const isSame = (a: Kept, b: Kept): boolean =>
  a.flips.size === b.flips.size &&
  [...a.flips].every((item) => b.flips.has(item)) &&
  a.rows.every((row, rank) =>
    row.every((item, index) => item === b.rows[rank]?.[index])
  );

/** The best of `best` and what sweeping `rows` up and down comes to. */
const swept = (
  rows: Item[][],
  flipped: ReadonlySet<Item>,
  best: Kept | null
): Kept | null => {
  let kept = best;
  let last: Kept | null = null;
  for (let sweep = 0; sweep < SWEEPS; sweep += 1) {
    const down = sweep % 2 === 0;
    for (const row of down ? rows : rows.toReversed()) {
      sortBy(row, down);
    }
    if (sweep % 4 === 3 || sweep < 2) {
      settle(rows);
      const now: Kept = {
        crossings: crossingsOf(rows),
        flips: new Set(flipped),
        rows: rows.map((row) => [...row]),
      };
      if (!kept || now.crossings < kept.crossings) {
        kept = now;
      }
      if (sweep > 2) {
        // Nothing changed in four sweeps, so the next four would only repeat them.
        if (last && isSame(last, now)) {
          break;
        }
        last = now;
      }
    }
  }
  return kept;
};

/** Gives the items of one connected part their `order`, for few crossings. */
export const orderItems = (items: readonly Item[]): void => {
  const flipped = watchFlips(items);
  let best: Kept | null = null;
  for (const start of startsOf(items)) {
    best = swept(walkedRows(items, start), flipped, best);
    if (best?.crossings === 0) {
      break;
    }
  }
  for (const item of items) {
    if (flipped.has(item) !== (best?.flips.has(item) ?? false)) {
      item.flip?.();
    }
  }
  for (const row of best?.rows ?? []) {
    numbered(row);
  }
};
