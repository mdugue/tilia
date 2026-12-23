import { expect, test } from "bun:test";

import { encodeIcns, encodeIco } from "../ico";
import {
  bareMarkSvg,
  faviconSvg,
  fitMark,
  MARK_CORE,
  MARK_RINGS,
  MARK_STROKE,
  MARK_TONES,
  markLayerPaths,
  mixHex,
  PAPER_LIGHT,
  plateIconFor,
  plateIconSvg,
} from "../mark";

const steps = (values: number[]): number[] =>
  values.slice(1).map((value, index) => value - (values[index] ?? 0));

test("the rings step evenly from the outer ring to the core", () => {
  const shapes = [...MARK_RINGS, MARK_CORE];
  const bottoms = shapes.map((shape) => shape.cy + shape.radius);
  const tops = shapes.map((shape) => shape.cy - shape.radius);
  for (const series of [steps(bottoms), steps(tops)]) {
    for (const value of series) {
      expect(value).toBeCloseTo(series[0] ?? 0);
    }
  }
  // Every ring leaves a gap at the top and stays above the one outside it.
  expect(steps(tops)[0]).toBeGreaterThan(MARK_STROKE);
  expect(steps(bottoms)[0]).toBeLessThan(0);
});

/** The radii the small icons use: 16 px (6) to 50 px (18). */
const SMALL_RADII = Array.from({ length: 13 }, (_, index) => index + 6);

test.each(SMALL_RADII)(
  "the mark fitted to a radius of %i px stays sharp and open",
  (size) => {
    const { center, core, rings } = fitMark(size);
    const [outer, middle] = rings;
    if (!(outer && middle)) {
      throw new Error("The mark has two rings");
    }
    for (const value of [
      core.cy,
      core.radius,
      ...rings.flatMap(({ cy, radius, stroke }) => [cy, radius, stroke]),
    ]) {
      // Whole pixels; `MARK_PIXEL` (8) also uses halves, whole at 2x.
      expect(Number.isInteger(size === 8 ? value * 2 : value)).toBe(true);
    }
    const middleTop = middle.cy - middle.radius;
    const middleBottom = middle.cy + middle.radius;
    // Open above the middle ring and above the core …
    expect(middleTop - outer.stroke).toBeGreaterThanOrEqual(2);
    expect(
      core.cy - core.radius - (middleTop + middle.stroke)
    ).toBeGreaterThanOrEqual(2);
    // … and each ring shows below the one inside it.
    expect(center * 2 - middleBottom).toBeGreaterThanOrEqual(1);
    expect(middleBottom - (core.cy + core.radius)).toBeGreaterThanOrEqual(1);
    expect(outer.stroke).toBeLessThanOrEqual(middle.stroke);
  }
);

test("small plates put the mark on whole pixels", () => {
  // 32 px of 1024 units: a pixel is 32 units, the middle is at 16 px.
  expect(plateIconFor(32, 0.225)).toContain("scale(32)");
  expect(plateIconFor(32, 0.225)).not.toContain("<filter");
  expect(plateIconFor(512, 0.225)).toContain("<filter");
});

test("the header of the site draws the mark fitted to its 28 px", async () => {
  const layout = await Bun.file(
    new URL("../../../../../apps/site/src/pages/layout.ts", import.meta.url)
  ).text();
  const { center, core, rings } = fitMark(11);
  const shift = 14 - center;
  for (const { cy, radius, stroke } of rings) {
    expect(layout).toContain(
      `cx="14" cy="${cy + shift}" r="${radius - stroke / 2}" stroke-width="${stroke}"`
    );
  }
  expect(layout).toContain(
    `cx="14" cy="${core.cy + shift}" r="${core.radius}"`
  );
});

test("the one-colour mark cuts every layer out of the one below", () => {
  const svg = bareMarkSvg("#ffffff", 0.6, MARK_TONES);
  expect(svg.match(/mask="url/gu)).toHaveLength(MARK_RINGS.length);
});

test("the mark grows lighter towards the outside", () => {
  const [outer, middle] = MARK_RINGS;
  expect(outer?.stroke).toBeLessThan(middle?.stroke ?? 0);
  expect(middle?.stroke).toBe(MARK_STROKE);
  const tones = steps([...MARK_TONES]);
  for (const value of tones) {
    expect(value).toBeCloseTo(tones[0] ?? 0);
  }
});

test("the plate draws every layer of the mark on paper", () => {
  const svg = plateIconSvg({
    corner: 0.2,
    layered: true,
    markScale: 0.6,
    scheme: PAPER_LIGHT,
    tones: MARK_TONES,
  });
  expect(svg.match(/filter="url\(#paper\)"/gu)).toHaveLength(
    MARK_RINGS.length + 1
  );
  expect(svg).toContain(PAPER_LIGHT.top);
  expect(markLayerPaths()).toHaveLength(MARK_RINGS.length + 1);
});

test("mixHex blends towards the base colour", () => {
  expect(mixHex("#000000", "#ffffff", 1)).toBe("#000000");
  expect(mixHex("#000000", "#ffffff", 0)).toBe("#ffffff");
  expect(mixHex("#000000", "#ffffff", 0.5)).toBe("#808080");
});

test("the favicon carries both colour schemes", () => {
  const svg = faviconSvg(
    { background: "#ffffff", foreground: "#000000" },
    { background: "#000000", foreground: "#ffffff" }
  );
  expect(svg).toContain("prefers-color-scheme:dark");
  expect(svg.match(/<circle/gu)).toHaveLength(MARK_RINGS.length + 1);
  expect(svg).toContain('class="a"');
});

test("encodeIco writes one directory entry per picture", () => {
  const small = new Uint8Array([1, 2, 3]);
  const large = new Uint8Array([4, 5]);
  const ico = encodeIco([
    { png: small, size: 16 },
    { png: large, size: 256 },
  ]);
  const view = new DataView(ico.buffer);
  expect(view.getUint16(2, true)).toBe(1);
  expect(view.getUint16(4, true)).toBe(2);
  expect(view.getUint8(6)).toBe(16);
  expect(view.getUint8(22)).toBe(0);
  expect(view.getUint32(14, true)).toBe(3);
  expect(view.getUint32(18, true)).toBe(38);
  expect(ico.slice(38)).toEqual(new Uint8Array([1, 2, 3, 4, 5]));
});

test("encodeIcns writes a typed entry per picture", () => {
  const icns = encodeIcns([
    { png: new Uint8Array([1, 2]), points: 16, scale: 1 },
    { png: new Uint8Array([3]), points: 512, scale: 2 },
  ]);
  const text = (from: number) =>
    String.fromCodePoint(...icns.slice(from, from + 4));
  const view = new DataView(icns.buffer);
  expect(text(0)).toBe("icns");
  expect(view.getUint32(4)).toBe(icns.length);
  expect(text(8)).toBe("icp4");
  expect(view.getUint32(12)).toBe(10);
  expect(text(18)).toBe("ic10");
  expect(() =>
    encodeIcns([{ png: new Uint8Array(), points: 48, scale: 1 }])
  ).toThrow();
});
