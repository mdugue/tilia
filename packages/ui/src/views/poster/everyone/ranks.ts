/*
 * The generation of every group of boxes: partners stand in one row,
 * children at least one row below their parents, and no line is longer
 * than it has to be.
 */

export type Link = readonly [upper: number, lower: number];

/** Who hangs from whom, by number. */
const neighbours = (count: number, links: readonly Link[]) => {
  const below: number[][] = Array.from({ length: count }, () => []);
  const above: number[][] = Array.from({ length: count }, () => []);
  for (const [upper, lower] of links) {
    below[upper]?.push(lower);
    above[lower]?.push(upper);
  }
  return { above, below };
};

/**
 * The links without those that lead back up: a person entered as their own
 * forebear would otherwise have no generation at all.
 */
export const withoutLoops = <T extends { link: Link }>(
  count: number,
  ties: readonly T[]
): T[] => {
  const from: T[][] = Array.from({ length: count }, () => []);
  for (const tie of ties) {
    from[tie.link[0]]?.push(tie);
  }
  const state = new Uint8Array(count);
  const kept: T[] = [];
  for (let start = 0; start < count; start += 1) {
    const path = state[start] === 0 ? [{ at: start, next: 0 }] : [];
    if (path.length > 0) {
      state[start] = 1;
    }
    for (let step = path.at(-1); step; step = path.at(-1)) {
      const tie = from[step.at]?.[step.next];
      step.next += 1;
      if (!tie) {
        state[step.at] = 2;
        path.pop();
        continue;
      }
      const [, lower] = tie.link;
      if (state[lower] === 1) {
        continue;
      }
      kept.push(tie);
      if (state[lower] === 0) {
        state[lower] = 1;
        path.push({ at: lower, next: 0 });
      }
    }
  }
  return kept;
};

/** Everyone from the top down, each after all above them. */
const fromTheTop = (count: number, links: readonly Link[]): number[] => {
  const { above, below } = neighbours(count, links);
  const waiting = above.map((list) => list.length);
  const order = waiting.flatMap((left, index) => (left === 0 ? [index] : []));
  for (const at of order) {
    for (const lower of below[at] ?? []) {
      const left = (waiting[lower] ?? 0) - 1;
      waiting[lower] = left;
      if (left === 0) {
        order.push(lower);
      }
    }
  }
  return order;
};

/** The groups that belong together, each a list of numbers. */
export const connected = (
  count: number,
  links: readonly Link[]
): number[][] => {
  const { above, below } = neighbours(count, links);
  const seen = new Uint8Array(count);
  const parts: number[][] = [];
  for (let start = 0; start < count; start += 1) {
    if (seen[start] === 0) {
      seen[start] = 1;
      const part = [start];
      for (const at of part) {
        for (const next of [...(above[at] ?? []), ...(below[at] ?? [])]) {
          if (seen[next] === 0) {
            seen[next] = 1;
            part.push(next);
          }
        }
      }
      parts.push(part);
    }
  }
  return parts;
};

/**
 * Generations measured from one group outwards, which makes nearly every
 * line one row long; then whoever is not below their parents moves down.
 */
const firstRanks = (count: number, links: readonly Link[]): number[] => {
  const { above, below } = neighbours(count, links);
  const ranks: number[] = Array.from({ length: count }, () => Number.NaN);
  for (let start = 0; start < count; start += 1) {
    if (Number.isNaN(ranks[start])) {
      ranks[start] = 0;
      const queue = [start];
      for (const at of queue) {
        const rank = ranks[at] ?? 0;
        for (const [list, next] of [
          [above[at], rank - 1],
          [below[at], rank + 1],
        ] as const) {
          for (const other of list ?? []) {
            if (Number.isNaN(ranks[other])) {
              ranks[other] = next;
              queue.push(other);
            }
          }
        }
      }
    }
  }
  for (const at of fromTheTop(count, links)) {
    for (const upper of above[at] ?? []) {
      ranks[at] = Math.max(ranks[at] ?? 0, (ranks[upper] ?? 0) + 1);
    }
  }
  return ranks;
};

/** All that hangs together through lines one row long. */
const tightAround = (
  start: number,
  ranks: readonly number[],
  { above, below }: ReturnType<typeof neighbours>
): Set<number> => {
  const found = new Set([start]);
  for (const at of found) {
    const rank = ranks[at] ?? 0;
    for (const other of below[at] ?? []) {
      if (ranks[other] === rank + 1) {
        found.add(other);
      }
    }
    for (const other of above[at] ?? []) {
      if (ranks[other] === rank - 1) {
        found.add(other);
      }
    }
  }
  return found;
};

const MOST_ROUNDS = 400;

/** What hangs together through lines one row long, and what moving it would do. */
interface Tight {
  members: Set<number>;
  /** By direction: how many more long lines get shorter than longer, and how far it can go. */
  down: { gain: number; room: number };
  up: { gain: number; room: number };
}

/** Every group's tight part, as the rows stand. */
const tightParts = (
  ranks: readonly number[],
  links: readonly Link[],
  around: ReturnType<typeof neighbours>
): Map<number, Tight> => {
  const parts = new Map<number, Tight>();
  for (const start of ranks.keys()) {
    if (!parts.has(start)) {
      const part: Tight = {
        down: { gain: 0, room: Number.POSITIVE_INFINITY },
        members: tightAround(start, ranks, around),
        up: { gain: 0, room: Number.POSITIVE_INFINITY },
      };
      for (const member of part.members) {
        parts.set(member, part);
      }
    }
  }
  for (const [upperId, lowerId] of links) {
    const upper = parts.get(upperId);
    const lower = parts.get(lowerId);
    if (upper && lower && upper !== lower) {
      const spare = (ranks[lowerId] ?? 0) - (ranks[upperId] ?? 0) - 1;
      upper.down.gain += 1;
      upper.down.room = Math.min(upper.down.room, spare);
      upper.up.gain -= 1;
      lower.up.gain += 1;
      lower.up.room = Math.min(lower.up.room, spare);
      lower.down.gain -= 1;
    }
  }
  return parts;
};

/**
 * Shortens long lines: what hangs together on one end of a long line moves
 * towards the other end as a whole, where that shortens more lines than it
 * lengthens.
 */
const shortened = (ranks: number[], links: readonly Link[]): number[] => {
  const around = neighbours(ranks.length, links);
  let parts = tightParts(ranks, links, around);
  for (let round = 0; round < MOST_ROUNDS; round += 1) {
    let moved = false;
    for (const [upper, lower] of links) {
      if ((ranks[lower] ?? 0) - (ranks[upper] ?? 0) <= 1) {
        continue;
      }
      for (const [end, way] of [
        [upper, "down"],
        [lower, "up"],
      ] as const) {
        const part = parts.get(end);
        if (part && part[way].gain > 0 && part[way].room > 0) {
          const by = way === "down" ? part[way].room : -part[way].room;
          for (const at of part.members) {
            ranks[at] = (ranks[at] ?? 0) + by;
          }
          parts = tightParts(ranks, links, around);
          moved = true;
          break;
        }
      }
    }
    if (!moved) {
      break;
    }
  }
  return ranks;
};

/** The row of every group, the first of each of the connected `parts` at 0. */
export const ranksOf = (
  count: number,
  links: readonly Link[],
  parts: readonly (readonly number[])[]
): number[] => {
  const ranks = shortened(firstRanks(count, links), links);
  for (const part of parts) {
    let top = Number.POSITIVE_INFINITY;
    for (const at of part) {
      top = Math.min(top, ranks[at] ?? 0);
    }
    for (const at of part) {
      ranks[at] = (ranks[at] ?? 0) - top;
    }
  }
  return ranks;
};
