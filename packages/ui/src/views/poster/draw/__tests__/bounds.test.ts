import { describe, expect, it } from "bun:test";

import { pathBox } from "../bounds";

describe("pathBox", () => {
  it("holds a circle written as two relative arcs", () => {
    const box = pathBox("M15,5a10,10 0 1 1 -20,0a10,10 0 1 1 20,0Z");
    expect(box?.left).toBeLessThanOrEqual(-5);
    expect(box?.left).toBeGreaterThan(-5.2);
    expect(box?.top).toBeLessThanOrEqual(-5);
    expect(box?.bottom).toBeGreaterThanOrEqual(15);
    expect(box?.bottom).toBeLessThan(15.2);
  });

  it("holds a sector of a ring, not the whole ring", () => {
    // A quarter of a ring of radius 100 around the origin, lower right.
    const box = pathBox("M100,0A100,100 0 0 1 0,100L0,80A80,80 0 0 0 80,0Z");
    expect(box?.left).toBeGreaterThanOrEqual(-1);
    expect(box?.top).toBeGreaterThanOrEqual(-1);
    expect(box?.right).toBeLessThan(101);
    expect(box?.bottom).toBeLessThan(101);
  });

  it("follows lines, relative steps and curves", () => {
    expect(pathBox("M0 0 L10 5 Q20 20 5 30")).toEqual({
      bottom: 30,
      left: 0,
      right: 20,
      top: 0,
    });
    expect(pathBox("M1,1h4v-3l-6,1")).toEqual({
      bottom: 1,
      left: -1,
      right: 5,
      top: -2,
    });
    expect(pathBox("")).toBeNull();
  });

  it("reads a number with an exponent as one number", () => {
    expect(pathBox("M5.5e-17 20 L30 40")).toEqual({
      bottom: 40,
      left: 5.5e-17,
      right: 30,
      top: 20,
    });
  });
});
