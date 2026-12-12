import { expect, test } from "bun:test";

import { addPlace, loadSnapshot, openTreeStore, placeLabel } from "@urahn/core";
import { createBunSqliteTestAdapter } from "@urahn/core/testing";

import { addNewPlace, newPlaceOf } from "../new-place";

const tree = async () => {
  const store = await openTreeStore(createBunSqliteTestAdapter());
  const ids = await store.write((tx) => {
    const germany = addPlace(tx, { name: "Deutschland", type: "country" });
    const bavaria = addPlace(tx, {
      name: "Bayern",
      parentId: germany,
      type: "state",
    });
    // A street of the same name deeper down must not win over the state.
    const town = addPlace(tx, { name: "Hof", parentId: bavaria, type: "city" });
    addPlace(tx, { name: "Bayern", parentId: town, type: "other" });
    return { bavaria, germany };
  });
  return { ids, store };
};

test("a single name becomes a place of its own", async () => {
  const { store } = await tree();
  const snapshot = await loadSnapshot(store.db);
  expect(newPlaceOf(snapshot, "  Lindenau ")).toEqual({
    name: "Lindenau",
    names: ["Lindenau"],
    parentId: null,
    within: null,
  });
  expect(newPlaceOf(snapshot, " , ")).toBeNull();
});

test("a known outer level becomes the parent, the shallowest one first", async () => {
  const { ids, store } = await tree();
  const snapshot = await loadSnapshot(store.db);
  expect(newPlaceOf(snapshot, "Neustadt, bayern")).toEqual({
    name: "Neustadt",
    names: ["Neustadt"],
    parentId: ids.bavaria,
    within: "Bayern, Deutschland",
  });
});

test("unknown levels between are made too, as an import makes them", async () => {
  const { ids, store } = await tree();
  const before = await loadSnapshot(store.db);
  const plan = newPlaceOf(before, "Kirche St. Peter, Neustadt, Deutschland");
  expect(plan).toMatchObject({
    names: ["Kirche St. Peter", "Neustadt"],
    parentId: ids.germany,
    within: "Neustadt, Deutschland",
  });
  if (!plan) {
    throw new Error("expected a plan");
  }
  const id = await store.write((tx) => addNewPlace(tx, plan));
  const after = await loadSnapshot(store.db);
  expect(placeLabel(after, id)).toBe("Kirche St. Peter, Neustadt, Deutschland");
  expect(after.places.size).toBe(before.places.size + 2);
});
