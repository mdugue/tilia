import { describe, expect, test } from "bun:test";

import {
  groupsOf,
  hueOf,
  huesOf,
  inked,
  OTHER,
  PALETTES,
  POSTER_PALETTES,
} from "../colours";

const lightness = (hex: string) => {
  const value = Number.parseInt(hex.slice(1), 16);
  // oxlint-disable-next-line no-bitwise -- the channels of a colour
  return Math.max(value >> 16, (value >> 8) & 255, value & 255);
};
describe("poster colours", () => {
  test("every group gets a colour of its own, the set's first", () => {
    for (const palette of POSTER_PALETTES) {
      if (palette === "mono") {
        continue;
      }
      const hues = huesOf(palette, 40).slice(0, 40);
      expect(hues.slice(0, 8)).toEqual([...PALETTES[palette]]);
      expect(new Set(hues).size).toBe(40);
      for (const hue of hues) {
        expect(hue).toMatch(/^#[0-9a-f]{6}$/u);
      }
    }
  });

  test("one colour gives shades of itself, the colour first", () => {
    const hues = huesOf("mono", 12, new Map(), "#2f6b4a").slice(0, 12);
    expect(hues[0]).toBe("#2f6b4a");
    expect(new Set(hues).size).toBe(12);
    for (const hue of hues) {
      expect(hue).toMatch(/^#[0-9a-f]{6}$/u);
    }
  });

  test("a colour of one's own replaces the set's, unknown too", () => {
    const hues = huesOf("earth", 12, new Map([[10, "#123456"]]));
    expect(hueOf(10, hues)).toBe("#123456");
    expect(hueOf(OTHER, hues)).toBe("#8c8577");
    expect(
      hueOf(OTHER, huesOf("earth", 3, new Map([[OTHER, "#abcdef"]])))
    ).toBe("#abcdef");
  });

  test("no group is left out, however many there are", () => {
    const counts = new Map<string | null, number>([
      ...Array.from(
        { length: 30 },
        (_, index) => [`place ${index}`, index + 1] as const
      ),
      [null, 99],
    ]);
    const groups = groupsOf(counts);
    expect(groups.size).toBe(30);
    expect(groups.get("place 29")).toBe(0);
  });
});

test("one colour for periods of time runs from dark to light", () => {
  const hues = huesOf("mono", 6, new Map(), "#2f6b4a", "time").slice(0, 6);
  const steps = hues.map(lightness);
  expect(steps).toEqual(steps.toSorted((a, b) => a - b));
  expect(new Set(hues).size).toBe(6);
});

test("a very pale or very dark colour still gives shades that differ", () => {
  for (const tone of ["#ffffcc", "#0a1a10"]) {
    const shades = huesOf("mono", 6, new Map(), tone).slice(0, 6);
    const ramp = huesOf("mono", 6, new Map(), tone, "time").slice(0, 6);
    expect(new Set(shades).size).toBe(6);
    expect(new Set(ramp).size).toBe(6);
  }
});

test("a fan's grandparents keep each parent's two sides close on the colour wheel", () => {
  const [fatherFather, fatherMother, motherFather, motherMother] = huesOf(
    "earth",
    4,
    new Map(),
    undefined,
    "sides"
  );
  // Blue stays first, teal joins it on the father's side; rose and orange
  // are the mother's, so neither parent's blend comes near the other side.
  expect([fatherFather, fatherMother]).toEqual(["#3b6ea8", "#2f8f8a"]);
  expect(new Set([motherFather, motherMother])).toEqual(
    new Set(["#c0703a", "#b84a5a"])
  );
});

test("a line never gets thinner than the paper takes", () => {
  expect(inked(0.18, { thin: 0.3 })).toBe(0.3);
  expect(inked(0.5, { thin: 0.3 })).toBe(0.5);
  expect(inked(0.18, {})).toBe(0.18);
});
