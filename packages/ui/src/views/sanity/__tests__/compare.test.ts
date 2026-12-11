import { describe, expect, test } from "bun:test";

import {
  addChild,
  addFamily,
  addPerson,
  createDemoTree,
  displayName,
  openTreeStore,
  personWeight,
} from "@urahn/core";
import type { TreeSnapshot } from "@urahn/core";
import { createBunSqliteTestAdapter } from "@urahn/core/testing";

import { comparisonOf, describeSide, keptByDefault } from "../compare";

const demo = async () => {
  const store = await openTreeStore(createBunSqliteTestAdapter());
  await createDemoTree(store);
  return store;
};

const idOf = (snapshot: TreeSnapshot, name: string): string => {
  const id = [...snapshot.persons.keys()].find(
    (personId) => displayName(snapshot, personId) === name
  );
  if (!id) {
    throw new Error(`No ${name} in the demo family.`);
  }
  return id;
};

describe("keptByDefault", () => {
  test("the fuller record stays, whichever comes first", async () => {
    const store = await demo();
    const bare = await store.write((tx) =>
      addPerson(tx, { name: { given: "Sabine", surname: "Wolf" } })
    );
    const snapshot = await store.snapshot();
    const full = idOf(snapshot, "Sabine Wolf");
    expect(personWeight(snapshot, full)).toBeGreaterThan(
      personWeight(snapshot, bare)
    );
    expect(keptByDefault(snapshot, bare, full)).toBe(full);
    expect(keptByDefault(snapshot, full, bare)).toBe(full);
  });

  test("on a tie the first stays", async () => {
    const store = await openTreeStore(createBunSqliteTestAdapter());
    const [first, second] = await store.write((tx) => [
      addPerson(tx, { name: { given: "Anna" } }),
      addPerson(tx, { name: { given: "Anna" } }),
    ]);
    const snapshot = await store.snapshot();
    expect(keptByDefault(snapshot, first, second)).toBe(first);
    expect(keptByDefault(snapshot, second, first)).toBe(second);
  });
});

describe("comparisonOf", () => {
  test("a parent and their child are compared but cannot be merged", async () => {
    const store = await openTreeStore(createBunSqliteTestAdapter());
    const [mother, daughter, stranger] = await store.write((tx) => {
      const anna = addPerson(tx, { name: { given: "Anna" }, sex: "F" });
      const child = addPerson(tx, { name: { given: "Anna" }, sex: "F" });
      addChild(tx, addFamily(tx, { partner1Id: anna }), child);
      return [anna, child, addPerson(tx, { name: { given: "Anna" } })];
    });
    const snapshot = await store.snapshot();
    const family = comparisonOf(snapshot, mother, daughter, "de", "–");
    expect(family.mergeable).toBe(false);
    expect(family.sides.map((side) => side.personId)).toEqual([
      mother,
      daughter,
    ]);
    expect(comparisonOf(snapshot, mother, stranger, "de", "–")).toMatchObject({
      keepId: mother,
      mergeable: true,
    });
  });
});

describe("describeSide", () => {
  test("names parents, partners and children once each", async () => {
    const store = await openTreeStore(createBunSqliteTestAdapter());
    const anna = await store.write((tx) => {
      const person = addPerson(tx, {
        name: { given: "Anna", surname: "Meier" },
        sex: "F",
      });
      const johann = addPerson(tx, { name: { given: "Johann" } });
      // Two unions with the same man: he is named once.
      addFamily(tx, { partner1Id: johann, partner2Id: person });
      addFamily(tx, { partner1Id: johann, partner2Id: person });
      addFamily(tx, { partner1Id: person });
      return person;
    });
    const snapshot = await store.snapshot();
    const side = describeSide(snapshot, anna, "de", "Ohne Namen");
    expect(side.name).toBe("Anna Meier");
    expect(side.sex).toBe("F");
    expect(side.partners).toEqual(["Johann"]);
    expect(side.parents).toEqual([]);
    expect(side.children).toEqual([]);
    expect(side.born).toBe("");
  });

  test("says when and where a life began and ended", async () => {
    const store = await demo();
    const snapshot = await store.snapshot();
    const side = describeSide(
      snapshot,
      idOf(snapshot, "Sabine Wolf"),
      "de",
      "Ohne Namen"
    );
    expect(side.born).not.toBe("");
    expect(side.parents.length).toBeGreaterThan(0);
    expect(side.lifespan).toMatch(/\d{4}/u);
  });
});
