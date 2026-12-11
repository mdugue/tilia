import { expect, test } from "bun:test";

import { encodeIcns, encodeIco } from "../ico";
import {
  faviconSvg,
  MARK_CORE,
  MARK_PIXEL,
  MARK_RINGS,
  MARK_STROKE,
  MARK_TONES,
  markLayerPaths,
  mixHex,
  PAPER_LIGHT,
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

test("the pixel mark keeps every edge on a whole unit", () => {
  const { core, rings } = MARK_PIXEL;
  const edges = [
    ...rings.flatMap(({ cy, radius, stroke }) => [
      cy - radius,
      cy + radius,
      cy - radius + stroke,
      cy + radius - stroke,
    ]),
    core.cy - core.radius,
    core.cy + core.radius,
  ];
  for (const edge of edges) {
    expect(Number.isInteger(edge)).toBe(true);
  }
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
  expect(svg.match(/fill-rule="evenodd"/gu)).toHaveLength(
    (MARK_RINGS.length + 1) * 2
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
