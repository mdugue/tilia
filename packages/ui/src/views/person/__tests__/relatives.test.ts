import { describe, expect, test } from "bun:test";

import { addChild, addEvent, addFamily, addPerson } from "@urahn/core";

import {
  date,
  fact,
  seededStore,
} from "../../../components/editors/__tests__/fixture";
import {
  siblingGroupsOf,
  stepParentsOf,
  stepSiblingsOf,
  stepChildrenOf,
  unionsOf,
} from "../relatives";

/** The household, plus Lena, Eva's daughter from an earlier marriage. */
const withLena = async () => {
  const { store, ids } = await seededStore();
  const lena = await store.write((tx) => {
    const otto = addPerson(tx, { name: { given: "Otto" }, sex: "M" });
    const daughter = addPerson(tx, { name: { given: "Lena" }, sex: "F" });
    fact(tx, daughter, "birth", "1735");
    const earlier = addFamily(tx, {
      partner1Id: otto,
      partner2Id: ids.secondWife,
    });
    addChild(tx, earlier, daughter);
    return daughter;
  });
  return { ids, lena, snapshot: await store.snapshot() };
};

describe("step relatives", () => {
  test("a parent's later partner is a step-parent", async () => {
    const { ids, snapshot } = await withLena();
    expect(stepParentsOf(snapshot, ids.anna)).toEqual([
      { personId: ids.secondWife, viaParentIds: [ids.father] },
    ]);
  });

  test("a partner who died before the birth is none", async () => {
    const { store, ids } = await seededStore();
    const snapshot = await store.snapshot();
    // Maria died in 1740, Fritz was born in 1743.
    expect(stepParentsOf(snapshot, ids.half)).toEqual([]);
  });

  test("a union that ended before the birth makes none", async () => {
    const { store, ids } = await seededStore();
    await store.write((tx) => {
      addEvent(tx, {
        date: date("1741"),
        familyId: ids.secondFamily,
        type: "divorce",
      });
    });
    const snapshot = await store.snapshot();
    expect(stepParentsOf(snapshot, ids.anna)).toHaveLength(1);
    const late = await store.write((tx) => {
      const child = addPerson(tx, { name: { given: "Paul" } });
      fact(tx, child, "birth", "1750");
      addChild(tx, ids.family, child);
      return child;
    });
    expect(stepParentsOf(await store.snapshot(), late)).toEqual([]);
  });

  test("the partner's children from other unions are step-children", async () => {
    const { ids, lena, snapshot } = await withLena();
    const unions = unionsOf(snapshot, ids.father);
    expect(
      unions.map((union) => stepChildrenOf(snapshot, ids.father, union))
    ).toEqual([[], [lena]]);
    const evas = unionsOf(snapshot, ids.secondWife);
    const withFather = evas.find((union) => union.partnerId === ids.father);
    expect(
      withFather && stepChildrenOf(snapshot, ids.secondWife, withFather)
    ).toEqual([ids.anna, ids.karl]);
  });

  test("a step-parent's children who share no parent are step-siblings", async () => {
    const { ids, lena, snapshot } = await withLena();
    const steps = stepParentsOf(snapshot, ids.anna);
    const siblings = siblingGroupsOf(snapshot, ids.anna);
    expect(stepSiblingsOf(snapshot, ids.anna, steps, siblings)).toEqual([lena]);
    // Fritz is Lena's half-brother through Eva, not her step-brother.
    const fritz = siblingGroupsOf(snapshot, ids.half);
    expect(
      stepSiblingsOf(
        snapshot,
        ids.half,
        stepParentsOf(snapshot, ids.half),
        fritz
      )
    ).toEqual([]);
  });
});
