import { describe, expect, test } from "bun:test";

import {
  addChild,
  addEvent,
  addFamily,
  addPerson,
  marriageOf,
} from "@urahn/core";

import {
  date,
  fact,
  seededStore,
} from "../../../components/editors/__tests__/fixture";
import {
  ADULT_YEARS,
  ageAtUnion,
  raisedIn,
  raisedLink,
  raisedTieOf,
  siblingGroupsOf,
  stepParentsOf,
  stepSiblingsOf,
  stepChildrenOf,
  stepTiesOf,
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
  return { ids, lena, snapshot: await store.snapshot(), store };
};

describe("step relatives", () => {
  test("a parent's later partner is a step-parent", async () => {
    const { ids, snapshot } = await withLena();
    expect(stepParentsOf(snapshot, ids.anna)).toEqual([
      {
        familyId: ids.secondFamily,
        personId: ids.secondWife,
        viaParentIds: [ids.father],
      },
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

  test("a child recorded as step-child grew up in the union", async () => {
    const { store, ids, lena } = await withLena();
    const before = await store.snapshot();
    const link = raisedLink(before, ids.secondFamily, ids.anna, ids.secondWife);
    expect(link).toEqual({
      relationToPartner1: "biological",
      relationToPartner2: "step",
      sortOrder: 1,
    });
    await store.write((tx) => {
      addChild(tx, ids.secondFamily, ids.anna, link);
    });
    const snapshot = await store.snapshot();
    // Eva is a parent in that family now, not one read from the tree.
    expect(stepParentsOf(snapshot, ids.anna)).toEqual([]);
    const withFather = unionsOf(snapshot, ids.secondWife).find(
      (union) => union.partnerId === ids.father
    );
    expect(withFather && raisedIn(withFather).map((c) => c.childId)).toEqual([
      ids.anna,
    ]);
    expect(
      withFather && stepChildrenOf(snapshot, ids.secondWife, withFather)
    ).toEqual([ids.karl]);
    // Fritz stays a half-brother although Anna is in his family now.
    const siblings = siblingGroupsOf(snapshot, ids.anna);
    expect(siblings.full).toEqual([ids.karl]);
    expect(siblings.half).toEqual([
      { personId: ids.half, sharedParentIds: [ids.father] },
    ]);
    // Eva's daughter is still a step-sister, and Eva's first husband no
    // step-father: a step-parent shares neither children nor partners.
    expect(
      stepSiblingsOf(
        snapshot,
        ids.anna,
        stepParentsOf(snapshot, ids.anna),
        siblings
      )
    ).toEqual([lena]);
  });

  test("a step-parent keeps one place, grown up with or not", async () => {
    const { store, ids } = await withLena();
    const before = await store.snapshot();
    const [open] = stepTiesOf(before, ids.anna);
    expect(open).toMatchObject({ link: null, personId: ids.secondWife });
    await store.write((tx) => {
      addChild(
        tx,
        ids.secondFamily,
        ids.anna,
        raisedLink(before, ids.secondFamily, ids.anna, ids.secondWife)
      );
    });
    const ties = stepTiesOf(await store.snapshot(), ids.anna);
    expect(ties).toHaveLength(1);
    expect(ties[0]).toMatchObject({
      familyId: ids.secondFamily,
      personId: ids.secondWife,
      viaParentIds: [ids.father],
    });
    expect(ties[0]?.link?.childId).toBe(ids.anna);
  });

  test("the only link to a parent is no place to grow up beside", async () => {
    const { store, ids } = await seededStore();
    const child = await store.write((tx) => {
      const paul = addPerson(tx, { name: { given: "Paul" } });
      addChild(tx, ids.secondFamily, paul, {
        relationToPartner1: "biological",
        relationToPartner2: "step",
      });
      return paul;
    });
    const snapshot = await store.snapshot();
    const [link] = snapshot.familiesByChild.get(child) ?? [];
    expect(link && raisedTieOf(snapshot, link)).toBeNull();
  });

  test("a couple before their wedding were a step-family already", async () => {
    const { store, ids } = await seededStore();
    await store.write((tx) => {
      // Anna, born in 1726, died before the wedding, not before the start.
      fact(tx, ids.anna, "death", "1745");
      addEvent(tx, {
        date: date("1748"),
        familyId: ids.secondFamily,
        type: "marriage",
      });
    });
    expect(stepTiesOf(await store.snapshot(), ids.anna)).toEqual([]);
    await store.write((tx) => {
      addEvent(tx, {
        date: date("1741"),
        familyId: ids.secondFamily,
        type: "partnership",
      });
    });
    expect(stepTiesOf(await store.snapshot(), ids.anna)).toHaveLength(1);
  });

  test("the age at a wedding tells a grown-up step-child", async () => {
    const { store, ids } = await seededStore();
    await store.write((tx) => {
      addEvent(tx, {
        date: date("1748"),
        familyId: ids.secondFamily,
        type: "marriage",
      });
    });
    const snapshot = await store.snapshot();
    const age = ageAtUnion(
      snapshot,
      marriageOf(snapshot, ids.secondFamily),
      ids.anna
    );
    expect(age?.years).toBe(22);
    expect((age?.minYears ?? 0) >= ADULT_YEARS).toBe(true);
    expect(
      ageAtUnion(snapshot, marriageOf(snapshot, ids.family), ids.anna)
    ).toBeNull();
  });
});
