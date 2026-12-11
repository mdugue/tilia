import { expect, test } from "bun:test";

import { cubicBezier } from "../css-token";

test("a cubic Bézier curve runs from 0 to 1 like the browser's", () => {
  const linear = cubicBezier(0, 0, 1, 1);
  expect(linear(0.3)).toBeCloseTo(0.3, 4);
  const move = cubicBezier(0.2, 0, 0, 1);
  expect(move(0)).toBe(0);
  expect(move(1)).toBe(1);
  // The emphasised curve starts gently and is near its end by the middle.
  expect(move(0.1)).toBeLessThan(0.2);
  expect(move(0.5)).toBeGreaterThan(0.85);
  let last = 0;
  for (let step = 1; step <= 20; step += 1) {
    const value = move(step / 20);
    expect(value).toBeGreaterThanOrEqual(last);
    last = value;
  }
});
