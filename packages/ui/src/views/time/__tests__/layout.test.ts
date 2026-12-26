import { describe, expect, test } from "bun:test";

import type { Life } from "../../family/rows";
import {
  crowdLayout,
  heldAt,
  layoutAt,
  lifeHeight,
  placeOf,
  startBetween,
} from "../layout";
import type { Scale, TimeLayout } from "../layout";
import { keyOf } from "../rows";
import type { TimeRow } from "../rows";

const lifeOf = (personId: string, from: number): Life => ({
  personId,
  years: { born: true, ends: true, from, to: from + 60 },
});
const HEAD: TimeRow = { count: 21, generation: 0, kind: "head", open: false };
const NEAR = lifeOf("near", 1850);
const OTHERS = Array.from({ length: 20 }, (_unused, index) =>
  lifeOf(`p${index}`, 1800 + (index % 5) * 10)
);
const AFAR: Scale = { from: 1800, scale: 2, width: 500 };

const axisAt = (zoom: number): Scale => ({ ...AFAR, scale: 2 * zoom });
const lifeRow = (life: Life): TimeRow => ({
  ...life,
  generation: 0,
  kind: "life",
});
const crowdRow: TimeRow = { generation: 0, kind: "crowd", lives: OTHERS };
const crowds = new Map([[keyOf(crowdRow), crowdLayout(OTHERS, AFAR)]]);

const dotsAt = (zoom: number): TimeLayout =>
  layoutAt([HEAD, lifeRow(NEAR), crowdRow], crowds, zoom);
const livesAt = (zoom: number): TimeLayout =>
  layoutAt([HEAD, lifeRow(NEAR), ...OTHERS.map(lifeRow)], new Map(), zoom);

describe("the time at every zoom", () => {
  test("lives grow at first and then keep their height", () => {
    expect(lifeHeight(1)).toBeLessThan(lifeHeight(1.5));
    expect(lifeHeight(2)).toBe(lifeHeight(8));
  });

  test("rows stand under each other without a gap", () => {
    const { heights, tops } = dotsAt(3);
    for (const [index, height] of heights.entries()) {
      expect((tops[index + 1] ?? 0) - (tops[index] ?? 0)).toBeCloseTo(height);
    }
  });

  test("what is held in a row stays at the same part of it", () => {
    const before = dotsAt(1);
    const after = dotsAt(2);
    const y = (before.tops[2] ?? 0) + (before.heights[2] ?? 0) / 2;
    const held = heldAt(before, axisAt(1), { x: 20, y });
    expect(held && placeOf(after, held)).toBeCloseTo(
      (after.tops[2] ?? 0) + (after.heights[2] ?? 0) / 2
    );
  });

  test("a dot under the fingers is the life there afterwards", () => {
    const before = dotsAt(5);
    const crowd = crowds.get(keyOf(crowdRow));
    const dot = crowd?.dots.find(({ personId }) => personId === "p7");
    const held = heldAt(before, axisAt(5), {
      x: (dot?.x ?? 0) * 5,
      y: (before.tops[2] ?? 0) + 8 + (dot?.y ?? 0) * 5,
    });
    expect(held?.personId).toBe("p7");
    const after = livesAt(6);
    const index = after.rows.findIndex(
      (row) => row.kind === "life" && row.personId === "p7"
    );
    expect(held && placeOf(after, held)).toBeCloseTo(
      (after.tops[index] ?? 0) + (after.heights[index] ?? 0) / 2
    );
  });

  test("beside a life the zoom goes to where it begins", () => {
    const layout = dotsAt(1);
    const y = (layout.tops[1] ?? 0) + 5;
    expect(heldAt(layout, AFAR, { x: 400, y })?.x).toBe(100);
    expect(heldAt(layout, AFAR, { x: 150, y })?.x).toBe(150);
  });

  test("the years follow the lives between two heights", () => {
    const layout = dotsAt(1);
    const [, first = 0, second = 0, end = 0] = layout.tops;
    expect(startBetween(layout, AFAR, first, second)).toBe(100);
    expect(startBetween(layout, AFAR, second, end)).toBeLessThan(50);
    // Only the name of the group: nothing to follow.
    expect(startBetween(layout, AFAR, 0, first)).toBeNull();
  });
});
