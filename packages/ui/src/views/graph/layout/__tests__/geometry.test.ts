import { describe, expect, test } from "bun:test";

import { neighbourInDirection } from "../navigate";
import { routePath } from "../path";
import type { LayoutNode } from "../types";

const box = (id: string, x: number, y: number): LayoutNode => ({
  height: 60,
  id,
  kind: "person",
  width: 180,
  x,
  y,
});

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

describe("neighbourInDirection", () => {
  const nodes = [
    box("dad", 0, 0),
    box("mum", 220, 0),
    box("me", 110, 200),
    box("sister", 330, 200),
  ];

  test("finds the nearest node in each direction", () => {
    expect(neighbourInDirection(nodes, "dad", "right")).toBe("mum");
    expect(neighbourInDirection(nodes, "mum", "left")).toBe("dad");
    expect(neighbourInDirection(nodes, "dad", "down")).toBe("me");
    expect(neighbourInDirection(nodes, "sister", "up")).toBe("mum");
    expect(neighbourInDirection(nodes, "me", "right")).toBe("sister");
  });

  test("returns null at the border and for unknown nodes", () => {
    expect(neighbourInDirection(nodes, "dad", "up")).toBeNull();
    expect(neighbourInDirection(nodes, "dad", "left")).toBeNull();
    expect(neighbourInDirection(nodes, "nobody", "down")).toBeNull();
  });
});
