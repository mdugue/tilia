import { describe, expect, test } from "bun:test";

import {
  computeFanLayout,
  FAN_DEFAULTS,
  FAN_OPENING,
  isArcFlipped,
  isRadialFlipped,
} from "../fan";
import { toRadians } from "../geometry";
import type { FanSegment } from "../types";

const slotsFor = (generations: number): (string | null)[] =>
  Array.from({ length: 2 ** (generations + 1) }, (_unused, sosa) =>
    sosa === 0 ? null : `p${sosa}`
  );

const ringOf = (segments: FanSegment[], ring: number): FanSegment[] =>
  segments.filter((segment) => segment.ring === ring);

describe("computeFanLayout", () => {
  test("one segment per slot plus the root disc", () => {
    const layout = computeFanLayout(slotsFor(5), 5);
    expect(layout.segments).toHaveLength(2 ** 6 - 1);
    expect(layout.segments[0]).toMatchObject({
      innerRadius: 0,
      outerRadius: FAN_DEFAULTS.centerRadius,
      personId: "p1",
      ring: 0,
      sosa: 1,
    });
    expect(layout.segments[0]?.textPlacement.mode).toBe("center");
  });

  test("angles of every ring sum to the opening", () => {
    const generations = 6;
    const layout = computeFanLayout(slotsFor(generations), generations);
    const opening = FAN_OPENING;
    for (let ring = 1; ring <= generations; ring += 1) {
      const segments = ringOf(layout.segments, ring);
      const total = segments.reduce(
        (sum, segment) => sum + segment.endAngle - segment.startAngle,
        0
      );
      expect(segments).toHaveLength(2 ** ring);
      expect(total).toBeCloseTo(opening, 9);
      expect(segments[0]?.startAngle).toBeCloseTo(-opening / 2, 9);
      expect(segments.at(-1)?.endAngle).toBeCloseTo(opening / 2, 9);
    }
  });

  test("Sosa positions: father slots left of mother slots, in order", () => {
    const { segments } = computeFanLayout(slotsFor(4), 4);
    const bySosa = new Map(segments.map((segment) => [segment.sosa, segment]));
    for (let sosa = 1; sosa < 16; sosa += 1) {
      const child = bySosa.get(sosa);
      const father = bySosa.get(sosa * 2);
      const mother = bySosa.get(sosa * 2 + 1);
      expect(father?.personId).toBe(`p${sosa * 2}`);
      expect(father?.childId).toBe(`p${sosa}`);
      expect(father?.endAngle).toBeCloseTo(mother?.startAngle ?? Number.NaN, 9);
      if (sosa > 1) {
        expect(father?.startAngle).toBeCloseTo(child?.startAngle ?? 0, 9);
        expect(mother?.endAngle).toBeCloseTo(child?.endAngle ?? 0, 9);
      }
    }
    expect(bySosa.get(2)?.startAngle).toBeLessThan(
      bySosa.get(3)?.startAngle ?? 0
    );
  });

  test("radii grow monotonically and rings touch", () => {
    const generations = 8;
    const { segments, outerRadius } = computeFanLayout(
      slotsFor(generations),
      generations
    );
    let previousOuter: number = FAN_DEFAULTS.centerRadius;
    for (let ring = 1; ring <= generations; ring += 1) {
      const [first] = ringOf(segments, ring);
      expect(first?.innerRadius).toBe(previousOuter);
      expect(first?.outerRadius).toBeGreaterThan(first?.innerRadius ?? 0);
      previousOuter = first?.outerRadius ?? 0;
    }
    expect(outerRadius).toBe(previousOuter);
  });

  test("inner rings use arc text, outer rings radial text, never back", () => {
    const { segments } = computeFanLayout(slotsFor(8), 8);
    const modes = Array.from(
      { length: 8 },
      (_unused, index) => ringOf(segments, index + 1)[0]?.textPlacement.mode
    );
    expect(modes[0]).toBe("arc");
    expect(modes.at(-1)).toBe("radial");
    const firstRadial = modes.indexOf("radial");
    expect(modes.slice(firstRadial).every((mode) => mode === "radial")).toBe(
      true
    );
    const [radialRing] = ringOf(segments, firstRadial + 1);
    const [arcRing] = ringOf(segments, 1);
    expect(
      (radialRing?.outerRadius ?? 0) - (radialRing?.innerRadius ?? 0)
    ).toBe(FAN_DEFAULTS.radialRingWidth);
    expect((arcRing?.outerRadius ?? 0) - (arcRing?.innerRadius ?? 0)).toBe(
      FAN_DEFAULTS.arcRingWidth
    );
  });

  test("text lines fit the segment they belong to", () => {
    const { segments } = computeFanLayout(slotsFor(6), 6);
    for (const segment of segments.filter((item) => item.ring > 0)) {
      const { mode, lines } = segment.textPlacement;
      expect(lines.length).toBeGreaterThan(0);
      for (const line of lines) {
        expect(line.maxLength).toBeGreaterThanOrEqual(0);
        if (mode === "arc") {
          expect(line.position).toBeGreaterThan(segment.innerRadius);
          expect(line.position).toBeLessThan(segment.outerRadius);
        } else {
          expect(line.maxLength).toBeLessThan(
            segment.outerRadius - segment.innerRadius
          );
        }
      }
    }
  });

  test("flip rule: arc text flips on the lower half only", () => {
    expect(isArcFlipped(0)).toBe(false);
    expect(isArcFlipped(toRadians(89))).toBe(false);
    expect(isArcFlipped(toRadians(-89))).toBe(false);
    expect(isArcFlipped(toRadians(91))).toBe(true);
    expect(isArcFlipped(toRadians(-135))).toBe(true);
    expect(isArcFlipped(toRadians(180))).toBe(true);
    expect(isRadialFlipped(toRadians(45))).toBe(false);
    expect(isRadialFlipped(toRadians(170))).toBe(false);
    expect(isRadialFlipped(toRadians(-10))).toBe(true);
  });

  test("arc text flips below the horizon, where the fan opens wider than half", () => {
    const { segments } = computeFanLayout(slotsFor(3), 3);
    const flipped = segments
      .filter((segment) => segment.textPlacement.flipped)
      .map((segment) => segment.sosa);
    // Ring 3: the outermost slots (8 and 15) are below the horizon.
    expect(flipped).toContain(8);
    expect(flipped).toContain(15);
    expect(flipped).not.toContain(9);
    expect(flipped).not.toContain(14);
    // Flipped lines stack towards the centre: the first line is innermost.
    const lines = segments.find((segment) => segment.sosa === 8)?.textPlacement
      .lines;
    expect(lines?.[0]?.position).toBeLessThan(lines?.at(-1)?.position ?? 0);
    const upright = segments.find((segment) => segment.sosa === 9)
      ?.textPlacement.lines;
    expect(upright?.[0]?.position).toBeGreaterThan(
      upright?.at(-1)?.position ?? 0
    );
  });

  test("bounds: the fan is wider than tall", () => {
    const fan = computeFanLayout(slotsFor(4), 4);
    expect(fan.bounds.width).toBeCloseTo(fan.outerRadius * 2 + 16, 6);
    expect(fan.bounds.height).toBeLessThan(fan.bounds.width);
    expect(fan.bounds.minY).toBeCloseTo(-fan.outerRadius - 8, 6);
  });

  test("empty slots keep their segment and remember the child", () => {
    const slots = slotsFor(2);
    slots[5] = null;
    slots[2] = null;
    slots[4] = null;
    const { segments } = computeFanLayout(slots, 2);
    const bySosa = new Map(segments.map((segment) => [segment.sosa, segment]));
    expect(bySosa.get(2)).toMatchObject({ childId: "p1", personId: null });
    expect(bySosa.get(4)).toMatchObject({ childId: null, personId: null });
    expect(segments).toHaveLength(7);
  });
});
