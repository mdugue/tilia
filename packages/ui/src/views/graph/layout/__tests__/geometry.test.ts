import { describe, expect, test } from "bun:test";

import { routePath } from "../path";

describe("routePath", () => {
  test("draws straight segments and rounds the bends", () => {
    expect(routePath([])).toBe("");
    expect(
      routePath([
        { x: 0, y: 0 },
        { x: 0, y: 40 },
      ])
    ).toBe("M 0 0 L 0 40");
    expect(
      routePath(
        [
          { x: 0, y: 0 },
          { x: 0, y: 20 },
          { x: 50, y: 20 },
          { x: 50, y: 40 },
        ],
        6
      )
    ).toBe("M 0 0 L 0 14 Q 0 20 6 20 L 44 20 Q 50 20 50 26 L 50 40");
  });

  test("never rounds more than half a segment", () => {
    expect(
      routePath(
        [
          { x: 0, y: 0 },
          { x: 0, y: 4 },
          { x: 50, y: 4 },
        ],
        6
      )
    ).toBe("M 0 0 L 0 2 Q 0 4 2 4 L 50 4");
  });
});
