import { describe, expect, test } from "bun:test";

import {
  computeFanLayout,
  FAN_DEFAULTS,
  isArcFlipped,
  isRadialFlipped,
  toRadians,
} from "..";
import type { FanSegment, OpeningAngle } from "..";

const OPENINGS: OpeningAngle[] = [180, 240, 300, 360];

const slotsFor = (generations: number): (string | null)[] =>
  Array.from({ length: 2 ** (generations + 1) }, (_unused, sosa) =>
    sosa === 0 ? null : `p${sosa}`
  );

const ringOf = (segments: FanSegment[], ring: number): FanSegment[] =>
  segments.filter((segment) => segment.ring === ring);

describe("computeFanLayout", () => {
  test("one segment per slot plus the root disc", () => {
    const layout = computeFanLayout(slotsFor(5), {
      generations: 5,
      openingAngle: 240,
    });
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

  test.each(OPENINGS)("angles of every ring sum to %i°", (openingAngle) => {
    const generations = 6;
    const layout = computeFanLayout(slotsFor(generations), {
      generations,
      openingAngle,
    });
    const opening = toRadians(openingAngle);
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
    const { segments } = computeFanLayout(slotsFor(4), {
      generations: 4,
      openingAngle: 180,
    });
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
    const { segments, outerRadius } = computeFanLayout(slotsFor(generations), {
      generations,
      openingAngle: 360,
    });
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
    const { segments } = computeFanLayout(slotsFor(8), {
      generations: 8,
      openingAngle: 180,
    });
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
    const { segments } = computeFanLayout(slotsFor(6), {
      generations: 6,
      openingAngle: 300,
    });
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
    expect(isArcFlipped(toRadians(350))).toBe(false);
    expect(isRadialFlipped(toRadians(45))).toBe(false);
    expect(isRadialFlipped(toRadians(170))).toBe(false);
    expect(isRadialFlipped(toRadians(-10))).toBe(true);
    expect(isRadialFlipped(toRadians(200))).toBe(true);
  });

  test("a 180° fan never flips arc text, a 360° fan flips the lower half", () => {
    const half = computeFanLayout(slotsFor(3), {
      generations: 3,
      openingAngle: 180,
    });
    expect(
      half.segments.some(
        (segment) =>
          segment.textPlacement.mode === "arc" && segment.textPlacement.flipped
      )
    ).toBe(false);
    const full = computeFanLayout(slotsFor(3), {
      generations: 3,
      openingAngle: 360,
    });
    const flipped = full.segments
      .filter((segment) => segment.textPlacement.flipped)
      .map((segment) => segment.sosa);
    // Ring 2: the outer quarters (4 and 7) are below the horizon.
    expect(flipped).toContain(4);
    expect(flipped).toContain(7);
    expect(flipped).not.toContain(5);
    expect(flipped).not.toContain(6);
    // Flipped lines stack towards the centre: the first line is innermost.
    const lines = full.segments.find((segment) => segment.sosa === 4)
      ?.textPlacement.lines;
    expect(lines?.[0]?.position).toBeLessThan(lines?.at(-1)?.position ?? 0);
    const upright = full.segments.find((segment) => segment.sosa === 5)
      ?.textPlacement.lines;
    expect(upright?.[0]?.position).toBeGreaterThan(
      upright?.at(-1)?.position ?? 0
    );
  });

  test("bounds: a half fan is wider than tall, a full fan is square", () => {
    const half = computeFanLayout(slotsFor(4), {
      generations: 4,
      openingAngle: 180,
    });
    expect(half.bounds.width).toBeCloseTo(half.outerRadius * 2 + 16, 6);
    expect(half.bounds.height).toBeLessThan(half.bounds.width);
    expect(half.bounds.minY).toBeCloseTo(-half.outerRadius - 8, 6);
    const full = computeFanLayout(slotsFor(4), {
      generations: 4,
      openingAngle: 360,
    });
    expect(full.bounds.width).toBeCloseTo(full.bounds.height, 6);
  });

  test("empty slots keep their segment and remember the child", () => {
    const slots = slotsFor(2);
    slots[5] = null;
    slots[2] = null;
    slots[4] = null;
    const { segments } = computeFanLayout(slots, {
      generations: 2,
      openingAngle: 180,
    });
    const bySosa = new Map(segments.map((segment) => [segment.sosa, segment]));
    expect(bySosa.get(2)).toMatchObject({ childId: "p1", personId: null });
    expect(bySosa.get(4)).toMatchObject({ childId: null, personId: null });
    expect(segments).toHaveLength(7);
  });
});
