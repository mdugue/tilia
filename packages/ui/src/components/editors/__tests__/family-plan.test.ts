import { describe, expect, test } from "bun:test";

import {
  addChild,
  addFamily,
  addPerson,
  familiesOfCouple,
  parentsOf,
  partnersOf,
} from "@urahn/core";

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

  test("siblings entered one by one share their parents' family", async () => {
    const { store, ids } = await seededStore();
    // Ernst is entered on his own and gets the father first: a family
    // of his own, waiting for the second parent.
    const ernst = await store.write((tx) =>
      addPerson(tx, { name: { given: "Ernst" } })
    );
    let snapshot = await store.snapshot();
    const first = planAddParent(snapshot, ernst, ids.father);
    await store.write((tx) => applyFamilyPlan(tx, first, ids.father));
    snapshot = await store.snapshot();
    const second = planAddParent(snapshot, ernst, ids.mother);
    expect(second).toMatchObject({ keepId: ids.family, kind: "merge-family" });
    const kept = await store.write((tx) =>
      applyFamilyPlan(tx, second, ids.mother, { snapshot, ties: [] })
    );
    expect(kept).toBe(ids.family);
    const after = await store.snapshot();
    expect(familiesOfCouple(after, ids.father, ids.mother)).toEqual([
      ids.family,
    ]);
    expect(
      (after.familiesByChild.get(ernst) ?? []).map((link) => link.familyId)
    ).toEqual([ids.family]);
  });

  test("a half-sibling keeps a family of their own", async () => {
    const { store, ids } = await seededStore();
    const { ernst, lena } = await store.write((tx) => ({
      ernst: addPerson(tx, { name: { given: "Ernst" } }),
      lena: addPerson(tx, { name: { given: "Lena" } }),
    }));
    let snapshot = await store.snapshot();
    await store.write((tx) =>
      applyFamilyPlan(
        tx,
        planAddParent(snapshot, ernst, ids.father),
        ids.father
      )
    );
    snapshot = await store.snapshot();
    // With someone the father has no family with, the free place is filled.
    const plan = planAddParent(snapshot, ernst, lena);
    expect(plan.kind).toBe("fill-slot");
  });

  test("a couple's family on its own page takes in their other one", async () => {
    const { store, ids } = await seededStore();
    const lone = await store.write((tx) =>
      addFamily(tx, { partner1Id: ids.mother })
    );
    const snapshot = await store.snapshot();
    expect(planJoinFamily(snapshot, lone, ids.father)).toEqual({
      keepId: lone,
      kind: "merge-family",
      otherId: ids.family,
    });
  });

  test("a sister as parent founds a further family, not her own", async () => {
    const { store, ids } = await seededStore();
    // Two children of a mother alone, whose family has a free place.
    const { elder, younger } = await store.write((tx) => {
      const family = addFamily(tx, { partner1Id: ids.secondWife });
      const lena = addPerson(tx, { name: { given: "Lena" } });
      const ernst = addPerson(tx, { name: { given: "Ernst" } });
      addChild(tx, family, lena);
      addChild(tx, family, ernst);
      return { elder: lena, younger: ernst };
    });
    const snapshot = await store.snapshot();
    const plan = planAddParent(snapshot, younger, elder);
    expect(plan).toEqual({
      as: "partner",
      childId: younger,
      kind: "new-family",
      partnerId: null,
    });
    await store.write((tx) => applyFamilyPlan(tx, plan, elder));
    const after = await store.snapshot();
    // Nobody became their own parent.
    expect(parentsOf(after, elder).map((link) => link.parentId)).toEqual([
      ids.secondWife,
    ]);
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

  test("a child goes to the union named, else to a new family", async () => {
    const { store, ids } = await seededStore();
    const snapshot = await store.snapshot();
    // Without a union named, the child is of another relationship: it gets
    // a union of its own, even beside the parent's only one.
    expect(planAddChild(snapshot, ids.mother, ids.secondWife)).toEqual({
      as: "child",
      childId: null,
      kind: "new-family",
      partnerId: ids.mother,
    });
    expect(
      planAddChild(snapshot, ids.mother, ids.secondWife, ids.family)
    ).toEqual({ familyId: ids.family, kind: "add-child", sortOrder: 2 });
    expect(planAddChild(snapshot, ids.father, ids.anna)).toEqual({
      kind: "none",
      reason: "already-linked",
    });
    // A partner of the parent is never their child.
    expect(planAddChild(snapshot, ids.mother, ids.father)).toEqual({
      kind: "none",
      reason: "self",
    });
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
