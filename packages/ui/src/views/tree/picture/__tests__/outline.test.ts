import { describe, expect, test } from "bun:test";

import { AS_IS, closedPath, outlinePoints } from "../outline";

const BOX = { height: 48, radius: 12, width: 170, x: 100, y: 50 };
const CARD = {
  endAngle: 0.5,
  innerRadius: 100,
  outerRadius: 160,
  scale: 1,
  startAngle: -0.5,
};

const middleOf = (values: number[]): number =>
  (Math.min(...values) + Math.max(...values)) / 2;

describe("the outline of a person on the way", () => {
  test("a box and a bent card have a point for each point of the other", () => {
    const box = outlinePoints({ box: BOX, kind: "box" });
    const card = outlinePoints({ kind: "arc", seen: AS_IS, shape: CARD });
    expect(card).toHaveLength(box.length);
  });

  test("goes round the box where it stands", () => {
    const points = outlinePoints({ box: BOX, kind: "box" });
    expect(middleOf(points.map(({ x }) => x))).toBeCloseTo(BOX.x, 6);
    expect(middleOf(points.map(({ y }) => y))).toBeCloseTo(BOX.y, 6);
    expect(Math.max(...points.map(({ x }) => x))).toBeCloseTo(185, 6);
  });

  test("a card lies between its two circles, upper side outwards", () => {
    const points = outlinePoints({ kind: "arc", seen: AS_IS, shape: CARD });
    const reach = points.map(({ x, y }) => Math.hypot(x, y));
    expect(Math.min(...reach)).toBeGreaterThanOrEqual(CARD.innerRadius);
    expect(Math.max(...reach)).toBeLessThanOrEqual(CARD.outerRadius);
    // Begins at the left end of the outer side.
    expect(points[0]?.x).toBeLessThan(0);
    expect(reach[0]).toBeGreaterThan(150);
  });

  test("the person in the middle is a circle", () => {
    const disc = { ...CARD, endAngle: Math.PI * 2, innerRadius: 0 };
    const points = outlinePoints({
      kind: "arc",
      seen: AS_IS,
      shape: { ...disc, startAngle: 0 },
    });
    for (const { x, y } of points) {
      expect(Math.hypot(x, y)).toBeCloseTo(disc.outerRadius, 6);
    }
  });

  test("is drawn as a closed path", () => {
    expect(
      closedPath([
        { x: 0, y: 0 },
        { x: 1.234, y: 5 },
      ])
    ).toBe("M0.00 0.00L1.23 5.00Z");
  });
});
