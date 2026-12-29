import { describe, expect, test } from "bun:test";

import { generationsIn, MOST_GENERATIONS } from "../reach";

/** Only the fathers' line is known, so many generations of it. */
const fathers = (generations: number): (string | null)[] => {
  const slots = Array.from<string | null>({ length: 2 ** (generations + 1) });
  slots.fill(null);
  for (let generation = 0; generation <= generations; generation += 1) {
    slots[2 ** generation] = `p${generation}`;
  }
  return slots;
};

describe("how far an ancestor chart reaches", () => {
  test("as far as somebody is known", () => {
    expect(generationsIn(fathers(7), false)).toBe(7);
  });

  test("one more with places for missing parents", () => {
    expect(generationsIn(fathers(7), true)).toBe(8);
  });

  test("never less than a small fan, and never too thin to draw", () => {
    expect(generationsIn(fathers(0), false)).toBe(2);
    expect(generationsIn(fathers(14), false)).toBe(MOST_GENERATIONS);
  });
});
