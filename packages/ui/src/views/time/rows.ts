import { childrenOf, parentsOf, partnersOf } from "@urahn/core";
import type { TreeSnapshot } from "@urahn/core";

import type { Years } from "../family/years";
import { straightLine } from "../tree-map/lives";

/*
 * Lives as rows, one for each person, a generation under the other as seen
 * from the person in the centre. Since a generation is born after the one
 * above it, the lives run down the page like stairs. Of a large family the
 * nearest have a row; the others of a generation stand together as dots
 * until they are asked for.
 */

/** So many more in a generation still get a row each. */
const FEW = 8;

export interface Life {
  personId: string;
  years: Years;
}

export type TimeRow =
  | {
      kind: "head";
      /** 1 for parents, -1 for children; `null` without a tie to the centre. */
      generation: number | null;
      /** Everybody of the generation, shown or not. */
      count: number;
      /** Whether some of them can be put away again. */
      open: boolean;
    }
  | ({ kind: "life"; generation: number | null } & Life)
  | { kind: "crowd"; generation: number | null; lives: readonly Life[] };

/** The key of a row, the same as long as it shows the same. */
export const keyOf = (row: TimeRow): string =>
  row.kind === "life" ? row.personId : `${row.kind} ${row.generation}`;

/** Everybody's generation as seen from the centre; strangers are not in it. */
export const generationsFrom = (
  snapshot: TreeSnapshot,
  rootId: string
): Map<string, number> => {
  const generations = new Map([[rootId, 0]]);
  // The loop also visits who is added while it runs: the shortest way counts.
  for (const [personId, generation] of generations) {
    const add = (other: string | null, step: number) => {
      if (other && !generations.has(other)) {
        generations.set(other, generation + step);
      }
    };
    for (const { partnerId } of partnersOf(snapshot, personId)) {
      add(partnerId, 0);
    }
    for (const { parentId } of parentsOf(snapshot, personId)) {
      add(parentId, 1);
    }
    for (const { childId } of childrenOf(snapshot, personId)) {
      add(childId, -1);
    }
  }
  return generations;
};

/** Who always has a row: the straight line, its partners, and siblings. */
export const nearestTo = (
  snapshot: TreeSnapshot,
  rootId: string
): ReadonlySet<string> => {
  const near = new Set(straightLine(snapshot, rootId));
  for (const { parentId } of parentsOf(snapshot, rootId)) {
    for (const { childId } of childrenOf(snapshot, parentId)) {
      near.add(childId);
    }
  }
  // Theirs only, and not the partners of those partners.
  const own = [...near];
  for (const personId of own) {
    for (const { partnerId } of partnersOf(snapshot, personId)) {
      if (partnerId) {
        near.add(partnerId);
      }
    }
  }
  return near;
};

/** By birth, a partner right below the one who was born first. */
const inOrder = (
  snapshot: TreeSnapshot,
  lives: readonly Life[]
): readonly Life[] => {
  const waiting = new Map(
    lives
      .toSorted((a, b) => a.years.from - b.years.from)
      .map((life) => [life.personId, life])
  );
  const ordered: Life[] = [];
  const take = (personId: string | null) => {
    const life = personId ? waiting.get(personId) : undefined;
    if (life) {
      waiting.delete(life.personId);
      ordered.push(life);
    }
  };
  // Who was taken along with a partner is no longer in it.
  for (const personId of waiting.keys()) {
    take(personId);
    for (const { partnerId } of partnersOf(snapshot, personId)) {
      take(partnerId);
    }
  }
  return ordered;
};

/** Generations from the oldest to the youngest, strangers last. */
const downwards = (a: number | null, b: number | null): number =>
  (b ?? Number.NEGATIVE_INFINITY) - (a ?? Number.NEGATIVE_INFINITY);

export const rowsOf = (
  snapshot: TreeSnapshot,
  rootId: string,
  lives: readonly Life[],
  /** The generations of which everybody has a row. */
  open: ReadonlySet<number | null>
): TimeRow[] => {
  const generations = generationsFrom(snapshot, rootId);
  const near = nearestTo(snapshot, rootId);
  const groups = new Map<number | null, Life[]>();
  for (const life of lives) {
    const generation = generations.get(life.personId) ?? null;
    const group = groups.get(generation);
    if (group) {
      group.push(life);
    } else {
      groups.set(generation, [life]);
    }
  }
  return [...groups]
    .toSorted(([a], [b]) => (a === b ? 0 : downwards(a, b)))
    .flatMap(([generation, group]): TimeRow[] => {
      const others = group.filter(({ personId }) => !near.has(personId));
      const isLarge = others.length > FEW;
      const isOpen = open.has(generation);
      const shown =
        isLarge && !isOpen
          ? group.filter(({ personId }) => near.has(personId))
          : group;
      return [
        {
          count: group.length,
          generation,
          kind: "head",
          open: isLarge && isOpen,
        },
        ...inOrder(snapshot, shown).map((life): TimeRow => ({
          ...life,
          generation,
          kind: "life",
        })),
        ...(isLarge && !isOpen
          ? [{ generation, kind: "crowd", lives: others } as const]
          : []),
      ];
    });
};

/**
 * Whether the names of a generation stand before its lives: where there is
 * more room, and on one side for all of them, so that they read as a list.
 */
export const namesBefore = (
  rows: readonly TimeRow[],
  middle: number
): ReadonlySet<number | null> => {
  const sums = new Map<number | null, number>();
  for (const row of rows) {
    if (row.kind === "life") {
      const off = (row.years.from + row.years.to) / 2 - middle;
      sums.set(row.generation, (sums.get(row.generation) ?? 0) + off);
    }
  }
  return new Set(
    [...sums].flatMap(([generation, sum]) => (sum > 0 ? [generation] : []))
  );
};

/** The side of one name: that of its generation, if there is room for it. */
export const isNameBefore = (
  { x, width }: { x: number; width: number },
  room: number,
  whole: number,
  wanted: boolean
): boolean => {
  const after = whole - x - width;
  if (wanted) {
    return x >= room || x > after;
  }
  return after < room && x > after;
};

/** Dots stacked over the year of their birth; the place of each, from below. */
export const stacked = (
  lives: readonly Life[],
  xOf: (year: number) => number,
  room: number
): { dots: { personId: string; x: number; y: number }[]; height: number } => {
  const heights = new Map<number, number>();
  let height = 0;
  const dots = lives.map(({ personId, years }) => {
    const column = Math.round(xOf(years.from) / room);
    const level = heights.get(column) ?? 0;
    heights.set(column, level + 1);
    height = Math.max(height, level + 1);
    return { personId, x: column * room, y: level * room };
  });
  return { dots, height: height * room };
};
