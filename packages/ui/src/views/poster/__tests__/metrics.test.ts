import { expect, test } from "bun:test";

import { measureWith } from "../metrics";

test("a text is as wide as its letters, bold where asked", () => {
  const measure = measureWith({
    average: 0.5,
    bold: { A: 0.8 },
    regular: { A: 0.6, i: 0.2 },
  });
  expect(measure("Ai")).toBeCloseTo(0.8);
  // A letter that was not measured counts as an average one.
  expect(measure("Ai", true)).toBeCloseTo(1.3);
});
