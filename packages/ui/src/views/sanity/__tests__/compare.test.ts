import { describe, expect, test } from "bun:test";

import {
  addChild,
  addEvent,
  addFamily,
  addPerson,
  createDemoTree,
  displayName,
  openTreeStore,
  parseDate,
  personWeight,
} from "@urahn/core";
import type { TreeSnapshot, Tx } from "@urahn/core";
import { createBunSqliteTestAdapter } from "@urahn/core/testing";

import { comparisonOf, keptByDefault } from "../compare";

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

/** A woman with a husband and a child of her own. */
const enter = (tx: Tx, born: string, given: string) => {
  const anna = addPerson(tx, {
    name: { given, surname: "Meier" },
    sex: "F",
  });
  const johann = addPerson(tx, { name: { given: "Johann" }, sex: "M" });
  const birth = addEvent(tx, {
    date: parseDate(born),
    principalId: anna,
    type: "birth",
  });
  const union = addFamily(tx, { partner1Id: johann, partner2Id: anna });
  const child = addPerson(tx, { name: { given: born } });
  addChild(tx, union, child);
  return { anna, birth, child, johann };
};

describe("what the comparison shows", () => {
  test("differing values are a choice, relatives entered twice are paired", async () => {
    const store = await openTreeStore(createBunSqliteTestAdapter());
    const [a, b] = await store.write((tx) => [
      enter(tx, "1856", "Anna"),
      enter(tx, "3 MAR 1856", "Anna Maria"),
    ]);
    const compared = comparisonOf(
      await store.snapshot(),
      a.anna,
      b.anna,
      "de",
      "Ohne Namen"
    );
    expect(compared.fields.map((field) => field.key)).toEqual([
      "name",
      "birth",
      "death",
    ]);
    const [name, birth, death] = compared.fields;
    expect(name?.choice).toBe(name?.values[0]?.id ?? "");
    // The closer date leads; without two deaths there is nothing to choose.
    expect(birth?.choice).toBe(b.birth);
    expect(death).toEqual({ choice: null, key: "death", values: [null, null] });
    expect(compared.same).toEqual({ [a.johann]: b.johann });
    const children = compared.relatives.find(
      (group) => group.relation === "child"
    );
    expect(children?.first.map((child) => child.personId)).toEqual([a.child]);
    expect(children?.second.map((child) => child.personId)).toEqual([b.child]);
  });

  test("a relative both records share stands once", async () => {
    const store = await openTreeStore(createBunSqliteTestAdapter());
    const [first, second, johann] = await store.write((tx) => {
      const anna = addPerson(tx, { name: { given: "Anna" }, sex: "F" });
      const again = addPerson(tx, { name: { given: "Anna" }, sex: "F" });
      const husband = addPerson(tx, { name: { given: "Johann" } });
      addFamily(tx, { partner1Id: husband, partner2Id: anna });
      addFamily(tx, { partner1Id: husband, partner2Id: again });
      return [anna, again, husband] as const;
    });
    const { relatives, fields } = comparisonOf(
      await store.snapshot(),
      first,
      second,
      "de",
      "Ohne Namen"
    );
    const partners = relatives.find((group) => group.relation === "partner");
    expect(partners?.shared.map((person) => person.personId)).toEqual([johann]);
    expect(partners?.first).toEqual([]);
    // The same name twice is no question.
    expect(fields[0]?.choice).toBeNull();
  });
});
