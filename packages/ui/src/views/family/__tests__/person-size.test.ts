import { describe, expect, test } from "bun:test";

import { boxDetailAt, closestZoom, OPENING, PERSON_BOX } from "../person-size";

describe("how a tree is zoomed (D-181)", () => {
  test("it opens whole only where each box has a name to be read", () => {
    expect(boxDetailAt(OPENING.whole * PERSON_BOX.width)).toBe("called");
    expect(boxDetailAt((OPENING.whole - 0.02) * PERSON_BOX.width)).toBe(
      "field"
    );
  });

  test("going closer ends at one size, or where the smallest is read", () => {
    expect(closestZoom()).toBe(1.5);
    expect(closestZoom(0.8)).toBe(1.5);
    expect(closestZoom(0.25)).toBe(4);
  });
});
