import { describe, expect, it } from "bun:test";

import { apply, applyInverse, matrixOf } from "../matrix";
import { trackOf } from "../track";

describe("trackOf", () => {
  it("follows a half circle over the top, left to right", () => {
    // From (-10, 0) clockwise over (0, -10) to (10, 0).
    const track = trackOf("M-10.00,0.00A10.00,10.00 0 0 1 10.00,0.00");
    expect(track?.length).toBeCloseTo(Math.PI * 10, 6);
    const top = track?.at((Math.PI * 10) / 2);
    expect(top?.x).toBeCloseTo(0, 6);
    expect(top?.y).toBeCloseTo(-10, 6);
    // At the top the line runs to the right.
    expect(Math.cos(top?.angle ?? 1)).toBeCloseTo(1, 6);
    expect(Math.sin(top?.angle ?? 1)).toBeCloseTo(0, 6);
  });

  it("follows an arc underneath the other way round", () => {
    const track = trackOf("M-10,0A10,10 0 0 0 10,0");
    const bottom = track?.at((Math.PI * 10) / 2);
    expect(bottom?.y).toBeCloseTo(10, 6);
    expect(Math.cos(bottom?.angle ?? 0)).toBeCloseTo(1, 6);
  });

  it("takes the long way for a large arc", () => {
    const track = trackOf("M0,-10A10,10 0 1 1 -10,0");
    expect(track?.length).toBeCloseTo(Math.PI * 15, 6);
  });

  it("follows straight parts and leaves other lines alone", () => {
    const track = trackOf("M0,0L3,4L3,10");
    expect(track?.length).toBeCloseTo(11, 6);
    expect(track?.at(8)).toMatchObject({ x: 3, y: 7 });
    expect(trackOf("M0,0C1,1 2,2 3,3")).toBeNull();
  });
});

describe("matrixOf", () => {
  it("reads translate, scale and a turn around a point", () => {
    const moved = apply(matrixOf("translate(10 20) scale(2)"), 1, 1);
    expect(moved).toEqual({ x: 12, y: 22 });
    const turned = apply(matrixOf("rotate(90 5 5)"), 6, 5);
    expect(turned.x).toBeCloseTo(5, 6);
    expect(turned.y).toBeCloseTo(6, 6);
    const back = applyInverse(matrixOf("translate(10 20) scale(2)"), 12, 22);
    expect(back).toEqual({ x: 1, y: 1 });
  });
});
