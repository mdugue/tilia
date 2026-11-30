import { describe, expect, test } from "bun:test";

import { moveRowIndex, nextSort, sortRows, withActiveIndex } from "../sort";

interface Row {
  id: string;
  name: string | null;
  year: number | null;
}

const ROWS: Row[] = [
  { id: "a", name: "Müller", year: 1802 },
  { id: "b", name: null, year: 1750 },
  { id: "c", name: "Abel", year: null },
  { id: "d", name: "muller", year: 1750 },
  { id: "e", name: "Zöllner 10", year: 1900 },
  { id: "f", name: "Zöllner 9", year: 1650 },
];

const COLUMNS = [
  { id: "name", sortValue: (row: Row) => row.name },
  { id: "year", sortValue: (row: Row) => row.year },
  { id: "plain" },
];

const ids = (rows: readonly Row[]) => rows.map((row) => row.id).join("");

describe("sortRows", () => {
  test("returns the input when nothing sorts", () => {
    expect(sortRows(ROWS, COLUMNS, null)).toBe(ROWS);
    expect(
      sortRows(ROWS, COLUMNS, { columnId: "plain", direction: "asc" })
    ).toBe(ROWS);
    expect(
      sortRows(ROWS, COLUMNS, { columnId: "nope", direction: "asc" })
    ).toBe(ROWS);
  });

  test("sorts text locale-aware, numerically and stably", () => {
    expect(
      ids(sortRows(ROWS, COLUMNS, { columnId: "name", direction: "asc" }))
    ).toBe("cadfeb");
  });

  test("keeps rows without a value last in both directions", () => {
    expect(
      ids(sortRows(ROWS, COLUMNS, { columnId: "year", direction: "asc" }))
    ).toBe("fbdaec");
    expect(
      ids(sortRows(ROWS, COLUMNS, { columnId: "year", direction: "desc" }))
    ).toBe("eabdfc");
  });

  test("does not mutate its input", () => {
    const before = ids(ROWS);
    sortRows(ROWS, COLUMNS, { columnId: "year", direction: "desc" });
    expect(ids(ROWS)).toBe(before);
  });
});

describe("nextSort", () => {
  test("cycles ascending → descending on the same column", () => {
    const first = nextSort(null, "name");
    expect(first).toEqual({ columnId: "name", direction: "asc" });
    const second = nextSort(first, "name");
    expect(second.direction).toBe("desc");
    expect(nextSort(second, "name").direction).toBe("asc");
  });

  test("starts ascending on another column", () => {
    expect(nextSort({ columnId: "name", direction: "desc" }, "year")).toEqual({
      columnId: "year",
      direction: "asc",
    });
  });
});

describe("row navigation", () => {
  test("moves and clamps", () => {
    expect(moveRowIndex("ArrowDown", 0, 3, 10)).toBe(1);
    expect(moveRowIndex("ArrowDown", 2, 3, 10)).toBe(2);
    expect(moveRowIndex("ArrowUp", 0, 3, 10)).toBe(0);
    expect(moveRowIndex("End", 0, 50, 10)).toBe(49);
    expect(moveRowIndex("Home", 30, 50, 10)).toBe(0);
    expect(moveRowIndex("PageDown", 5, 50, 10)).toBe(15);
    expect(moveRowIndex("PageUp", 5, 50, 10)).toBe(0);
  });

  test("ignores other keys and empty tables", () => {
    expect(moveRowIndex("a", 0, 3, 10)).toBeNull();
    expect(moveRowIndex("ArrowDown", 0, 0, 10)).toBeNull();
  });

  test("keeps the active row in the rendered range", () => {
    expect(withActiveIndex([10, 11, 12], 3, 100)).toEqual([3, 10, 11, 12]);
    expect(withActiveIndex([10, 11, 12], 40, 100)).toEqual([10, 11, 12, 40]);
    expect(withActiveIndex([10, 11, 12], 11, 100)).toEqual([10, 11, 12]);
    expect(withActiveIndex([0, 1], 5, 2)).toEqual([0, 1]);
    expect(withActiveIndex([], -1, 0)).toEqual([]);
  });
});
