import { describe, expect, test } from "bun:test";

import type { PosterLayout } from "../layout";
import { POSTER_MARGIN } from "../paper";
import { posterGrid, registerOf, squareAt } from "../register";

const box = (
  personId: string,
  x: number,
  y: number,
  partners: string[] = []
) => ({
  generation: 0,
  height: 17,
  key: personId,
  from: null,
  hue: -1,
  partners,
  personId,
  text: { name: personId, partners: [], years: "" },
  width: 48,
  x,
  y,
});

describe("name register", () => {
  test("a sheet is divided into about twelve squares along its long side", () => {
    const grid = posterGrid(841, 1189);
    expect(grid.rows).toBe(12);
    expect(grid.columns).toBe(8);
    expect(squareAt(grid, POSTER_MARGIN + 1, POSTER_MARGIN + 1)).toBe("A1");
    expect(squareAt(grid, 841, 1189)).toBe("H12");
  });

  test("every person is listed with the squares where their name stands", () => {
    const layout: PosterLayout = {
      boxes: [box("a", 0, 0, ["b"]), box("c", 500, 900)],
      groups: [],
      height: 1000,
      legend: [],
      lines: [],
      nameSizes: [3.6],
      shown: 3,
      width: 600,
    };
    const entries = registerOf(layout, 841, 1189, 1);
    const squares = new Map(
      entries.map((entry) => [entry.personId, entry.squares])
    );
    expect(squares.get("a")).toEqual(squares.get("b"));
    expect(squares.get("a")?.[0]?.startsWith("B")).toBe(true);
    expect(squares.get("c")?.[0]).not.toBe(squares.get("a")?.[0]);
  });
});
