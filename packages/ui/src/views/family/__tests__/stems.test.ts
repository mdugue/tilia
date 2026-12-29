import { describe, expect, test } from "bun:test";

import type { PersonRow } from "../../persons/rows";
import { byStem, stemsOf } from "../stems";

const rowsOf = (counts: Record<string, number>): PersonRow[] =>
  Object.entries(counts).flatMap(([surname, count]) =>
    Array.from(
      { length: count },
      // oxlint-disable-next-line typescript/no-unsafe-type-assertion -- only the name counts here
      (_, index) => ({ id: `${surname}-${index}`, surname }) as PersonRow
    )
  );

describe("stemsOf", () => {
  test("the most frequent name comes first, rare ones have no colour", () => {
    const { of, stems } = stemsOf(
      rowsOf({ "": 9, Brandt: 3, Lindner: 5, Wolf: 2 })
    );
    expect(stems.map(({ surname }) => surname)).toEqual(["Lindner", "Brandt"]);
    expect(of("Brandt-0")).toBe(1);
    expect(of("Wolf-0")).toBe(-1);
    expect(of("nobody")).toBe(-1);
  });

  test("no more names than there are colours", () => {
    const rows = rowsOf(
      Object.fromEntries(
        Array.from({ length: 10 }, (_, index) => [`Name ${index}`, 4])
      )
    );
    expect(stemsOf(rows).stems).toHaveLength(8);
    expect(stemsOf(rows)).toBe(stemsOf(rows));
  });
});

test("byStem puts those without a colour last", () => {
  const groups = byStem([-1, 2, 0, 2], (stem) => stem);
  expect(groups.map(({ stem }) => stem)).toEqual([0, 2, -1]);
  expect(groups[1]?.items).toHaveLength(2);
});
