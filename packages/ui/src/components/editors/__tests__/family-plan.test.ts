import { describe, expect, test } from "bun:test";

import { addFamily, addPerson, parentsOf, partnersOf } from "@urahn/core";

import {
  applyFamilyPlan,
  freeSlotOf,
  orderChildren,
  planAddChild,
  planAddParent,
  planAddPartner,
  planChildOfFamily,
  planJoinFamily,
} from "../family-plan";
import { seededStore } from "./fixture";

describe("family link planning", () => {
  test("a first parent founds a family around the child", async () => {
    const { store, ids } = await seededStore();
    const snapshot = await store.snapshot();
    const plan = planAddParent(snapshot, ids.mother, ids.secondWife);
    expect(plan).toEqual({
      as: "partner",
      childId: ids.mother,
      kind: "new-family",
      partnerId: null,
    });
    await store.write((tx) => applyFamilyPlan(tx, plan, ids.secondWife));
    const after = await store.snapshot();
    expect(parentsOf(after, ids.mother).map((link) => link.parentId)).toEqual([
      ids.secondWife,
    ]);
  });

  test("a second parent fills the free slot of the parent family", async () => {
    const { store, ids } = await seededStore();
    const { family, orphanParent } = await store.write((tx) => {
      const parent = addPerson(tx, { sex: "F" });
      const created = addFamily(tx, { partner2Id: parent });
      return { family: created, orphanParent: parent };
    });
    await store.write((tx) =>
      applyFamilyPlan(
        tx,
        { familyId: family, kind: "add-child", sortOrder: 0 },
        ids.secondWife
      )
    );
    const snapshot = await store.snapshot();
    expect(freeSlotOf(snapshot, family)).toBe(1);
    const plan = planAddParent(snapshot, ids.secondWife, ids.karl);
    expect(plan).toEqual({ familyId: family, kind: "fill-slot", slot: 1 });
    await store.write((tx) => applyFamilyPlan(tx, plan, ids.karl));
    const after = await store.snapshot();
    expect(
      parentsOf(after, ids.secondWife)
        .map((link) => link.parentId)
        .toSorted()
    ).toEqual([ids.karl, orphanParent].toSorted());
    expect(freeSlotOf(after, family)).toBeNull();
  });

  test("a third parent gets a further parent family", async () => {
    const { store, ids } = await seededStore();
    const snapshot = await store.snapshot();
    expect(planAddParent(snapshot, ids.anna, ids.secondWife)).toEqual({
      as: "partner",
      childId: ids.anna,
      kind: "new-family",
      partnerId: null,
    });
    expect(planAddParent(snapshot, ids.anna, ids.father)).toEqual({
      kind: "none",
      reason: "already-linked",
    });
    expect(planAddParent(snapshot, ids.anna, ids.anna)).toEqual({
      kind: "none",
      reason: "self",
    });
  });

  test("a full family refuses a third partner", async () => {
    const { store, ids } = await seededStore();
    const snapshot = await store.snapshot();
    expect(planJoinFamily(snapshot, ids.family, ids.secondWife)).toEqual({
      kind: "none",
      reason: "family-full",
    });
    expect(planJoinFamily(snapshot, ids.family, ids.mother)).toEqual({
      kind: "none",
      reason: "already-linked",
    });
  });

  test("a partner founds a new union unless the couple exists", async () => {
    const { store, ids } = await seededStore();
    const snapshot = await store.snapshot();
    expect(planAddPartner(snapshot, ids.father, ids.mother)).toEqual({
      kind: "none",
      reason: "already-linked",
    });
    const plan = planAddPartner(snapshot, ids.anna, ids.half);
    expect(plan).toEqual({
      as: "partner",
      childId: null,
      kind: "new-family",
      partnerId: ids.anna,
    });
    await store.write((tx) => applyFamilyPlan(tx, plan, ids.half));
    const after = await store.snapshot();
    expect(partnersOf(after, ids.anna).map((link) => link.partnerId)).toEqual([
      ids.half,
    ]);
    const [union] = after.familiesByPartner.get(ids.anna) ?? [];
    expect(
      after.partnersByFamily.get(union ?? "")?.map((partner) => partner.slot)
    ).toEqual([1, 2]);
  });

  test("a child goes to the only union, else to a new family", async () => {
    const { store, ids } = await seededStore();
    const snapshot = await store.snapshot();
    expect(planAddChild(snapshot, ids.mother, ids.secondWife)).toEqual({
      familyId: ids.family,
      kind: "add-child",
      sortOrder: 2,
    });
    // The father has two unions: without a choice, a new family is made.
    expect(planAddChild(snapshot, ids.father, ids.secondWife)).toEqual({
      as: "child",
      childId: null,
      kind: "new-family",
      partnerId: ids.father,
    });
    expect(
      planAddChild(snapshot, ids.father, ids.mother, ids.secondFamily)
    ).toEqual({ familyId: ids.secondFamily, kind: "add-child", sortOrder: 1 });
    expect(planAddChild(snapshot, ids.father, ids.anna)).toEqual({
      kind: "none",
      reason: "already-linked",
    });
    // A child from another relationship gets a union of its own.
    expect(
      planAddChild(snapshot, ids.mother, ids.secondWife, undefined, true)
    ).toEqual({
      as: "child",
      childId: null,
      kind: "new-family",
      partnerId: ids.mother,
    });
    expect(
      planAddChild(snapshot, ids.mother, ids.anna, undefined, true)
    ).toEqual({ kind: "none", reason: "already-linked" });
    expect(planChildOfFamily(snapshot, ids.family, ids.father)).toEqual({
      kind: "none",
      reason: "self",
    });
  });

  test("moving a child renumbers only what changed", () => {
    const children = [
      { childId: "a", id: "1", sortOrder: 0 },
      { childId: "b", id: "2", sortOrder: 0 },
      { childId: "c", id: "3", sortOrder: 2 },
    ];
    expect(orderChildren(children, ["2", "1", "3"])).toEqual([
      { id: "1", sortOrder: 1 },
    ]);
    expect(orderChildren(children, ["1", "3", "2"])).toEqual([
      { id: "3", sortOrder: 1 },
      { id: "2", sortOrder: 2 },
    ]);
    expect(orderChildren(children, ["3", "1", "2"])).toEqual([
      { id: "3", sortOrder: 0 },
      { id: "1", sortOrder: 1 },
      { id: "2", sortOrder: 2 },
    ]);
    // A child the order does not name keeps its place after the others.
    expect(orderChildren(children, ["2", "1"])).toEqual([
      { id: "1", sortOrder: 1 },
    ]);
  });
});
