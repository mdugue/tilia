import { expect, test } from "bun:test";

import { treeFigures } from "@urahn/core";

import { treeOf } from "../../poster/__tests__/family-tree";
import { narrowedTo } from "../narrowed";

test("only the persons asked for are counted, a family with one of them once", async () => {
  const snapshot = await treeOf([
    [
      ["Otto", "Emma"],
      ["Karl", "Paul"],
    ],
    [["Fremd"], ["Fern"]],
  ]);
  const idOf = (name: string): string =>
    [...snapshot.persons.keys()].find((id) =>
      snapshot.namesByPerson.get(id)?.some(({ given }) => given === name)
    ) ?? name;
  const some = narrowedTo(snapshot, new Set([idOf("Otto"), idOf("Karl")]));
  expect([...some.persons.keys()].toSorted()).toEqual(
    [idOf("Otto"), idOf("Karl")].toSorted()
  );
  expect(some.families.size).toBe(1);
  expect(() => treeFigures(some, null)).not.toThrow();
  expect(snapshot.persons.size).toBe(6);
});
