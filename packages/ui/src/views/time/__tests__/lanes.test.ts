import { describe, expect, test } from "bun:test";

import { treeOf } from "../../poster/__tests__/family-tree";
import { lanesOf, stepsFrom } from "../lanes";

const OPTIONS = { from: 1800, gap: 4, roomFor: () => 0, scale: 1 };

const life = (personId: string, from: number, to: number) => ({
  personId,
  years: { born: true, ends: true, from, to },
});

describe("lives in rows", () => {
  test("one after the other share a row, at the same time they do not", () => {
    const lanes = lanesOf(
      [life("a", 1800, 1850), life("b", 1860, 1900), life("c", 1840, 1880)],
      new Map(),
      OPTIONS
    );
    expect(lanes.map((bars) => bars.map(({ personId }) => personId))).toEqual([
      ["a", "b"],
      ["c"],
    ]);
  });

  test("the nearest to the person in the centre stand on top", () => {
    const [top] = lanesOf(
      [life("far", 1800, 1850), life("near", 1800, 1850)],
      new Map([
        ["near", 1],
        ["far", 5],
      ]),
      OPTIONS
    );
    expect(top?.[0]?.personId).toBe("near");
  });

  test("a short life has room for its name", () => {
    const lanes = lanesOf(
      [life("child", 1800, 1801), life("other", 1810, 1850)],
      new Map(),
      { ...OPTIONS, roomFor: () => 40 }
    );
    expect(lanes.length).toBe(2);
  });
});

test("steps go over parents, partners and children, and end at strangers", async () => {
  const snapshot = await treeOf([
    [["Otto", "Emma"], ["Karl"]],
    [["Karl", "Rosa"], ["Hans"]],
    [["Fremd"], ["Fern"]],
  ]);
  const idOf = (name: string): string =>
    [...snapshot.persons.keys()].find((id) =>
      snapshot.namesByPerson.get(id)?.some(({ given }) => given === name)
    ) ?? name;
  const steps = stepsFrom(snapshot, idOf("Otto"));
  expect(steps.get(idOf("Karl"))).toBe(1);
  expect(steps.get(idOf("Hans"))).toBe(2);
  expect(steps.has(idOf("Fremd"))).toBe(false);
});
