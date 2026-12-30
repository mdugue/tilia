import { expect, test } from "bun:test";

import { addName } from "@urahn/core";

import { likelySurnames } from "../likely-surnames";
import { seededStore } from "./fixture";

test("a sibling or child is offered the parents' surnames", async () => {
  const { store, ids } = await seededStore();
  const snapshot = await store.snapshot();
  expect(
    likelySurnames(snapshot, {
      familyId: ids.family,
      kind: "sibling",
      personId: ids.anna,
    })
  ).toEqual(["Lindner", "Weber"]);
  expect(
    likelySurnames(snapshot, {
      familyId: ids.secondFamily,
      kind: "family-child",
    })
  ).toEqual(["Lindner", "Koch"]);
  // Without a union only the parent's own name is known.
  expect(
    likelySurnames(snapshot, { kind: "child", personId: ids.mother })
  ).toEqual(["Weber"]);
});

test("the surname the children already have comes first, the birth name counts", async () => {
  const { store, ids } = await seededStore();
  await store.write((tx) => {
    addName(tx, ids.anna, {
      given: "Anna",
      surname: "Lindner-Weber",
      type: "birth",
    });
  });
  const snapshot = await store.snapshot();
  expect(
    likelySurnames(snapshot, { familyId: ids.family, kind: "family-child" })
  ).toEqual(["Lindner-Weber", "Lindner"]);
});

test("a partner or a parent gets no offer", async () => {
  const { store, ids } = await seededStore();
  const snapshot = await store.snapshot();
  expect(
    likelySurnames(snapshot, { kind: "partner", personId: ids.anna })
  ).toEqual([]);
  expect(
    likelySurnames(snapshot, { kind: "parent", personId: ids.anna })
  ).toEqual([]);
  expect(likelySurnames(snapshot, null)).toEqual([]);
});

test("a surname is offered with its particle", async () => {
  const { store, ids } = await seededStore();
  await store.write((tx) => {
    addName(tx, ids.anna, {
      given: "Anna",
      surname: "Berg",
      surnamePrefix: "von",
      type: "birth",
    });
  });
  const snapshot = await store.snapshot();
  expect(
    likelySurnames(snapshot, { familyId: ids.family, kind: "family-child" })
  ).toEqual(["von Berg", "Lindner"]);
});
