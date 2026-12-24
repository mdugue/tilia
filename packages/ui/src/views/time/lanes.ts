import { childrenOf, parentsOf, partnersOf } from "@urahn/core";
import type { TreeSnapshot } from "@urahn/core";

import type { Years } from "../family/years";

/*
 * Lives as bars in rows: several lives share a row, one after the other. The
 * nearest to the person in the centre come first, so they stand on top.
 */

const relatives = (snapshot: TreeSnapshot, personId: string): string[] => [
  ...partnersOf(snapshot, personId).flatMap(({ partnerId }) =>
    partnerId ? [partnerId] : []
  ),
  ...parentsOf(snapshot, personId).map(({ parentId }) => parentId),
  ...childrenOf(snapshot, personId).map(({ childId }) => childId),
];

/** Everybody by the steps to the person in the centre; strangers are not in it. */
export const stepsFrom = (
  snapshot: TreeSnapshot,
  rootId: string
): Map<string, number> => {
  const steps = new Map([[rootId, 0]]);
  // The loop also visits who is added while it runs.
  for (const [personId, step] of steps) {
    for (const other of relatives(snapshot, personId)) {
      if (!steps.has(other)) {
        steps.set(other, step + 1);
      }
    }
  }
  return steps;
};

export interface Bar {
  personId: string;
  years: Years;
  /** From the left edge, and how long, in pixels. */
  x: number;
  width: number;
}

export interface LaneOptions {
  /** Pixels one year takes. */
  scale: number;
  /** The year at the left edge. */
  from: number;
  /** The room a name needs, in pixels. */
  roomFor: (personId: string) => number;
  gap: number;
}

/** Puts each life into the first row that has room for it. */
export const lanesOf = (
  lives: readonly { personId: string; years: Years }[],
  steps: ReadonlyMap<string, number>,
  { scale, from, roomFor, gap }: LaneOptions
): Bar[][] => {
  const stepOf = (personId: string): number =>
    steps.get(personId) ?? Number.MAX_SAFE_INTEGER;
  const ordered = lives.toSorted(
    (a, b) =>
      stepOf(a.personId) - stepOf(b.personId) || a.years.from - b.years.from
  );
  const lanes: Bar[][] = [];
  for (const { personId, years } of ordered) {
    const x = (years.from - from) * scale;
    const width = Math.max((years.to - years.from) * scale, roomFor(personId));
    const bar = { personId, width, x, years };
    const lane = lanes.find((bars) =>
      bars.every(
        (other) =>
          other.x + other.width + gap <= x || x + width + gap <= other.x
      )
    );
    if (lane) {
      lane.push(bar);
    } else {
      lanes.push([bar]);
    }
  }
  return lanes;
};
