import { describe, expect, test } from "bun:test";

import { alongTime, BINS, boxOf, inHeap, inIslands, inRows } from "../arrange";
import type { Outline, Spot } from "../arrange";

const disc = (radius: number, persons = radius): Outline => ({
  persons,
  profile: new Float64Array(BINS).fill(radius),
  radius,
});

const outlines = [40, 30, 30, 20, 20, 20, 15, 15, 15, 15, 14, 14, 14].map(
  (radius) => disc(radius)
);

const overlap = (spots: readonly Spot[]) => {
  let most = 0;
  for (const [a, one] of spots.entries()) {
    for (const [b, other] of spots.entries()) {
      if (a < b) {
        const reach = (outlines[a]?.radius ?? 0) + (outlines[b]?.radius ?? 0);
        most = Math.max(
          most,
          reach - Math.hypot(one.x - other.x, one.y - other.y)
        );
      }
    }
  }
  return most;
};

const shape = (spots: readonly Spot[]) => {
  const box = boxOf(outlines, spots);
  return (box.maxX - box.minX) / (box.maxY - box.minY);
};

describe("arrangements of the stems", () => {
  test("filling the sheet comes out upright, the heap round", () => {
    const pulls = outlines.map(() => null);
    const fill = inHeap(outlines, pulls, true);
    const round = inHeap(outlines, pulls, false);
    expect(overlap(fill)).toBeLessThanOrEqual(8);
    expect(overlap(round)).toBeLessThanOrEqual(8);
    expect(shape(fill)).toBeLessThan(shape(round));
  });

  test("rows go from the largest down and do not touch", () => {
    const spots = inRows(outlines);
    expect(overlap(spots)).toBeLessThanOrEqual(0);
    expect(spots[0]?.y ?? 0).toBeLessThan(spots.at(-1)?.y ?? 0);
  });

  test("islands keep the fans of a colour together and apart from the others", () => {
    const groups = outlines.map((_, index) => index % 2);
    const { spots, islands } = inIslands(outlines, groups, (group) => ({
      name: `${group}`,
      size: 8,
      height: 8,
      width: 40,
    }));
    expect(islands).toHaveLength(2);
    expect(overlap(spots)).toBeLessThanOrEqual(8);
    const middle = (group: number) => {
      const own = spots.filter((_, index) => groups[index] === group);
      return own.reduce((sum, spot) => sum + spot.x, 0) / own.length;
    };
    expect(middle(0)).not.toBeCloseTo(middle(1), 0);
  });

  test("along time an earlier founder stands further left", () => {
    const years = outlines.map((_, index) =>
      index === 3 ? null : 1700 + index * 20
    );
    const { spots, scale } = alongTime(outlines, years);
    expect(spots[12]?.x ?? 0).toBeGreaterThan(spots[1]?.x ?? 0);
    expect(scale?.first).toBe(1700);
    expect(scale?.undated ?? null).not.toBeNull();
    expect(spots[3]?.x ?? 0).toBeGreaterThan(spots[12]?.x ?? 0);
  });

  test("along time without any year the fans fill the sheet instead", () => {
    const { spots, scale } = alongTime(
      outlines,
      outlines.map(() => null)
    );
    expect(scale).toBeNull();
    expect(overlap(spots)).toBeLessThanOrEqual(8);
  });

  test("along time fans that share a year still do not land on each other", () => {
    const { spots } = alongTime(
      outlines,
      outlines.map((_, index) => (index === 0 ? 1800 : null))
    );
    expect(overlap(spots)).toBeLessThanOrEqual(8);
  });
});
