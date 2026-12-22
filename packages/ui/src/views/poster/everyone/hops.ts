import type { ChildLink } from "./groups";
import type { KinUnion } from "./kin";
import { footOf, leftOf, passingItem, RAIL_AT } from "./standing";
import type { Standing } from "./standing";
import type { Bar } from "./tracks";

/*
 * The lines from every couple to their children, in steps from one row to
 * the next.
 */

/** One step of a line: from an item to one in the row below. */
export interface Hop {
  upper: Standing;
  lower: Standing;
  upperAt: number;
  lowerAt: number;
  /** How much it wants to be straight. */
  weight: number;
  /** The stretch across it shares with the rest of its family. */
  bar: Bar;
  /** The step above it, where the line comes from further up. */
  before: Hop | null;
  /** The children it arrives at. */
  ends: ChildLink[];
}

/** A line passing a row is worth keeping straight. */
const PASS_WEIGHT = 6;

/** `list` by what `keyOf` says of each. */
const by = <T, K>(list: readonly T[], keyOf: (item: T) => K): Map<K, T[]> => {
  const groups = new Map<K, T[]>();
  for (const item of list) {
    const key = keyOf(item);
    const group = groups.get(key);
    if (group) {
      group.push(item);
    } else {
      groups.set(key, [item]);
    }
  }
  return groups;
};

/** Where a line goes on from. */
type From = Pick<Hop, "upper" | "upperAt" | "before">;

/** A step from `from`, entered at both its ends. */
const joined = (
  from: From,
  bar: Bar,
  to: Pick<Hop, "lower" | "lowerAt" | "weight" | "ends">
): Hop => {
  const hop: Hop = { ...from, ...to, bar };
  hop.upper.downs.push(hop);
  hop.lower.ups.push(hop);
  bar.hops.push(hop);
  return hop;
};

interface Lines {
  hops: Hop[];
  bars: Bar[];
  /** What stands in rows only for a line to pass. */
  passing: Standing[];
}

/** Every family's line, row by row, joined to the items it meets. */
export const hopsOf = (
  links: readonly ChildLink[],
  unions: readonly KinUnion[],
  items: ReadonlyMap<number, Standing>,
  boxWidth: number
): Lines => {
  const hops: Hop[] = [];
  const bars: Bar[] = [];
  const passing: Standing[] = [];
  for (const [union, children] of by(links, (child) => child.union)) {
    const source = items.get(children[0]?.link[0] ?? -1);
    if (!source) {
      continue;
    }
    let from: From = {
      before: null,
      upper: source,
      upperAt: footOf(source, union, unions[union]?.parents[0], boxWidth),
    };
    const byItem = by(children, ({ link }) => items.get(link[1]));
    const deepest = Math.max(
      ...[...byItem.keys()].map((item) => item?.rank ?? 0)
    );
    for (let { rank } = source; rank < deepest; rank += 1) {
      const bar: Bar = { hops: [], rank, y: 0 };
      bars.push(bar);
      for (const [lower, ends] of byItem) {
        if (lower?.rank !== rank + 1) {
          continue;
        }
        if (lower.pile) {
          hops.push(
            joined(from, bar, { ends, lower, lowerAt: RAIL_AT, weight: 1 })
          );
          continue;
        }
        for (const end of ends) {
          const lowerAt = leftOf(lower, end.childId) + boxWidth / 2;
          hops.push(
            joined(from, bar, { ends: [end], lower, lowerAt, weight: 1 })
          );
        }
      }
      if (rank + 1 < deepest) {
        const pass = passingItem(rank + 1);
        passing.push(pass);
        const before = joined(from, bar, {
          ends: [],
          lower: pass,
          lowerAt: 0,
          weight: PASS_WEIGHT,
        });
        hops.push(before);
        from = { before, upper: pass, upperAt: 0 };
      }
    }
  }
  return { bars, hops, passing };
};

/** A line this close to straight leaves its parents a little beside their middle instead of bending, in mm. */
const NEARLY = 5;

/** Straightens what the rows left almost straight. */
export const unkinked = (bars: readonly Bar[]): void => {
  for (const { hops } of bars) {
    const offs = hops
      .map((hop) => hop.lower.x + hop.lowerAt - hop.upper.x - hop.upperAt)
      .toSorted((a, b) => Math.abs(a) - Math.abs(b));
    const [off = 0] = offs;
    if (Math.abs(off) < NEARLY && !hops.some((hop) => hop.upper.width === 0)) {
      for (const hop of hops) {
        hop.upperAt += off;
      }
    }
  }
};
