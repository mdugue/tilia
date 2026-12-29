import { describe, expect, test } from "bun:test";

import type { Life } from "../../family/rows";
import { treeOf } from "../../poster/__tests__/family-tree";
import type { TestFamily } from "../../poster/__tests__/family-tree";
import { generationsFrom, isNameBefore, rowsOf, stacked } from "../rows";

const FAMILIES: readonly TestFamily[] = [
  [
    ["Otto", "Emma"],
    ["Karl", "Rosa"],
  ],
  [["Karl", "Lena"], ["Paul"]],
  [["Fremd"], ["Kind"]],
];
const BORN = {
  Emma: 1850,
  Fremd: 1900,
  Karl: 1880,
  Kind: 1930,
  Lena: 1890,
  Otto: 1845,
  Paul: 1915,
  Rosa: 1882,
};

const treeWithIds = async (
  families: readonly TestFamily[],
  born: Record<string, number>
) => {
  const snapshot = await treeOf(families, born);
  const names = new Map(
    [...snapshot.names.values()].map((name) => [name.personId, name.given])
  );
  const idOf = (name: string) =>
    [...names].find(([, given]) => given === name)?.[0] ?? "";
  const lives: Life[] = Object.entries(born).map(([name, from]) => ({
    personId: idOf(name),
    years: { born: true, ends: true, from, to: from + 60 },
  }));
  return { idOf, lives, names, snapshot };
};

describe("lives by generation", () => {
  test("the oldest generation first, partners together, strangers last", async () => {
    const { idOf, lives, names, snapshot } = await treeWithIds(FAMILIES, BORN);
    const rows = rowsOf(snapshot, idOf("Karl"), lives, new Set());
    expect(
      rows.map((row) =>
        row.kind === "life" ? names.get(row.personId) : row.generation
      )
    ).toEqual([
      1,
      "Otto",
      "Emma",
      0,
      "Karl",
      "Lena",
      "Rosa",
      -1,
      "Paul",
      null,
      "Fremd",
      "Kind",
    ]);
    expect(generationsFrom(snapshot, idOf("Karl")).has(idOf("Kind"))).toBe(
      false
    );
  });

  test("by birth while nobody is chosen, and everybody has a row", async () => {
    const { lives, names, snapshot } = await treeWithIds(FAMILIES, BORN);
    const rows = rowsOf(snapshot, null, lives, new Set());
    expect(
      rows.map((row) =>
        row.kind === "life" ? names.get(row.personId) : row.generation
      )
    ).toEqual([
      1800,
      "Otto",
      1850,
      "Emma",
      "Karl",
      "Lena",
      "Rosa",
      1900,
      "Fremd",
      "Paul",
      "Kind",
    ]);
  });

  test("many who are far away stand together until they are asked for", async () => {
    const cousins = Array.from({ length: 12 }, (_, index) => `Vetter${index}`);
    const { idOf, lives, snapshot } = await treeWithIds(
      [...FAMILIES, [["Rosa"], cousins]],
      { ...BORN, ...Object.fromEntries(cousins.map((name) => [name, 1910])) }
    );
    const closed = rowsOf(snapshot, idOf("Karl"), lives, new Set());
    const crowd = closed.find((row) => row.kind === "crowd");
    expect(crowd?.lives).toHaveLength(12);
    expect(crowd?.generation).toBe(-1);
    const open = rowsOf(snapshot, idOf("Karl"), lives, new Set([-1]));
    expect(open.some((row) => row.kind === "crowd")).toBe(false);
    expect(open.filter((row) => row.kind === "life")).toHaveLength(
      lives.length
    );
  });
});

test("a name stands on the side of its generation, if there is room", () => {
  const early = { width: 20, x: 10 };
  const late = { width: 20, x: 370 };
  expect(isNameBefore(early, 100, 400, false)).toBe(false);
  expect(isNameBefore(late, 100, 400, false)).toBe(true);
  expect(isNameBefore(late, 100, 400, true)).toBe(true);
  expect(isNameBefore(early, 100, 400, true)).toBe(false);
});

test("born in the same year, dots stand on each other", () => {
  const years = { born: true, ends: true, from: 1900, to: 1950 };
  const { dots, height } = stacked(
    [
      { personId: "a", years },
      { personId: "b", years },
    ],
    () => 50,
    5
  );
  expect(dots.map(({ y }) => y)).toEqual([0, 5]);
  expect(height).toBe(10);
});
