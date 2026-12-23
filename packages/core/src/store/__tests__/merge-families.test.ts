import { describe, expect, test } from "bun:test";

import { parseDate } from "../../dates";
import { checkPerson, runSanityChecks } from "../../sanity";
import { familyChildren } from "../../schema";
import { citationsFor, parentsOf } from "../../snapshot";
import { createBunSqliteTestAdapter } from "../../testing";
import { ChildTies } from "../child-ties";
import {
  addChild,
  addCitation,
  addEvent,
  addFamily,
  addPerson,
  addSource,
} from "../commands";
import {
  canMergeFamilies,
  familiesOfCouple,
  mergeFamilies,
  tieClashesOf,
} from "../merge-families";
import { openTreeStore } from "../store";

const QUIET = { includeDuplicates: false, includeMissingSources: false };

/*
 * Peter and Maria, entered twice: once with their wedding and Anna, once
 * (the places the other way round) with Bernd, whose relation to Maria
 * is an adoption, and Anna again with a citation of her own.
 */
const setup = async () => {
  const store = await openTreeStore(createBunSqliteTestAdapter(), {
    name: "Test",
  });
  const ids = await store.write((tx) => {
    const peter = addPerson(tx, { name: { given: "Peter" }, sex: "M" });
    const maria = addPerson(tx, { name: { given: "Maria" }, sex: "F" });
    const anna = addPerson(tx, { name: { given: "Anna" } });
    const bernd = addPerson(tx, { name: { given: "Bernd" } });
    const first = addFamily(tx, {
      partner1Id: peter,
      partner2Id: maria,
      type: "unknown",
    });
    addChild(tx, first, anna);
    addEvent(tx, {
      date: parseDate("1950"),
      familyId: first,
      type: "marriage",
    });
    const second = addFamily(tx, {
      partner1Id: maria,
      partner2Id: peter,
      type: "marriage",
    });
    addChild(tx, second, bernd, { relationToPartner1: "adopted" });
    const annaAgain = addChild(tx, second, anna);
    const source = addSource(tx, { title: "Taufbuch" });
    addCitation(tx, {
      sourceId: source,
      targets: [
        { id: annaAgain, kind: "family_child" },
        { id: second, kind: "family" },
      ],
    });
    return { anna, bernd, first, maria, peter, second };
  });
  return { ids, store };
};

describe("mergeFamilies", () => {
  test("a couple's second family moves into the first", async () => {
    const { ids, store } = await setup();
    const before = await store.snapshot();
    expect(familiesOfCouple(before, ids.maria, ids.peter)).toEqual([
      ids.first,
      ids.second,
    ]);
    await store.write((tx) => {
      mergeFamilies(tx, before, ids.first, [ids.second], new ChildTies());
    });
    const after = await store.snapshot();
    expect(after.families.has(ids.second)).toBe(false);
    expect(familiesOfCouple(after, ids.peter, ids.maria)).toEqual([ids.first]);
    expect(
      (after.partnersByFamily.get(ids.first) ?? []).map((p) => [
        p.slot,
        p.personId,
      ])
    ).toEqual([
      [1, ids.peter],
      [2, ids.maria],
    ]);
    const children = after.childrenByFamily.get(ids.first) ?? [];
    expect(children.map((child) => child.childId).toSorted()).toEqual(
      [ids.anna, ids.bernd].toSorted()
    );
    // Bernd was adopted by Maria; her place is now the second one.
    const bernd = children.find((child) => child.childId === ids.bernd);
    expect(bernd?.relationToPartner1).toBe("biological");
    expect(bernd?.relationToPartner2).toBe("adopted");
    // Anna's citation stays with her parentage, the family's with the family.
    const anna = children.find((child) => child.childId === ids.anna);
    expect(citationsFor(after, "family_child", anna?.id ?? "")).toHaveLength(1);
    expect(citationsFor(after, "family", ids.first)).toHaveLength(1);
    expect(after.eventsByFamily.get(ids.first)).toHaveLength(1);
    expect(after.families.get(ids.first)?.type).toBe("marriage");
    expect(
      after.families
        .get(ids.first)
        ?.extensions?.some((node) => node.value === ids.second)
    ).toBe(true);
  });

  test("a single parent's family moves into the couple's", async () => {
    const { ids, store } = await setup();
    const lone = await store.write((tx) => {
      const carl = addPerson(tx, { name: { given: "Carl" } });
      const family = addFamily(tx, { partner1Id: ids.maria });
      addChild(tx, family, carl);
      return family;
    });
    const before = await store.snapshot();
    expect(canMergeFamilies(before, ids.first, lone)).toBe(true);
    await store.write((tx) => {
      mergeFamilies(tx, before, ids.first, [lone], new ChildTies());
    });
    const after = await store.snapshot();
    expect(after.childrenByFamily.get(ids.first)).toHaveLength(2);
    expect(after.partnersByFamily.get(ids.first)).toHaveLength(2);
  });

  test("a family with someone else is not taken in", async () => {
    const { ids, store } = await setup();
    const other = await store.write((tx) => {
      const otto = addPerson(tx, { name: { given: "Otto" } });
      return addFamily(tx, { partner1Id: ids.maria, partner2Id: otto });
    });
    const snapshot = await store.snapshot();
    expect(canMergeFamilies(snapshot, ids.first, other)).toBe(false);
    expect(canMergeFamilies(snapshot, ids.first, ids.first)).toBe(false);
  });

  test("a child taken out can be put back", async () => {
    const { ids, store } = await setup();
    const before = await store.snapshot();
    const row = before.childrenByFamily
      .get(ids.first)
      ?.find((child) => child.childId === ids.anna);
    await store.write((tx) => {
      tx.remove(familyChildren, row?.id ?? "");
    });
    await store.write((tx) => {
      addChild(tx, ids.first, ids.anna);
    });
    const after = await store.snapshot();
    expect(after.familiesByChild.get(ids.anna)).toHaveLength(2);
  });
});

describe("duplicate_family", () => {
  test("names the couple once, with the oldest family", async () => {
    const { ids, store } = await setup();
    const snapshot = await store.snapshot();
    const found = runSanityChecks(snapshot, QUIET).filter(
      (issue) => issue.code === "duplicate_family"
    );
    expect(found).toHaveLength(1);
    expect(found[0]?.personIds).toEqual([ids.peter, ids.maria]);
    expect(found[0]?.familyId).toBe(ids.first);
    expect(found[0]?.params.count).toBe(2);
    expect(
      checkPerson(snapshot, ids.maria, QUIET).some(
        (issue) => issue.code === "duplicate_family"
      )
    ).toBe(true);
  });

  test("two single-parent families of one person are no duplicate", async () => {
    const store = await openTreeStore(createBunSqliteTestAdapter(), {
      name: "Test",
    });
    await store.write((tx) => {
      const eva = addPerson(tx, { name: { given: "Eva" } });
      addFamily(tx, { partner1Id: eva });
      addFamily(tx, { partner1Id: eva });
    });
    const snapshot = await store.snapshot();
    expect(
      runSanityChecks(snapshot, QUIET).some(
        (issue) => issue.code === "duplicate_family"
      )
    ).toBe(false);
  });
});

/** Setup, and a third family of the two that tells of Bernd once more. */
const twoTies = async () => {
  const { ids, store } = await setup();
  const third = await store.write((tx) => {
    const family = addFamily(tx, {
      partner1Id: ids.maria,
      partner2Id: ids.peter,
    });
    addChild(tx, family, ids.bernd, { relationToPartner2: "foster" });
    return family;
  });
  return { ids: { ...ids, third }, store };
};

describe("a child told in two ways", () => {
  test("both ties are named before merging, the kept one first", async () => {
    const { ids, store } = await twoTies();
    const snapshot = await store.snapshot();
    // In the second family Maria adopted Bernd; the third says otherwise.
    expect(tieClashesOf(snapshot, ids.second, [ids.third])).toEqual([
      {
        childId: ids.bernd,
        parentId: ids.maria,
        relations: ["adopted", "biological"],
      },
      {
        childId: ids.bernd,
        parentId: ids.peter,
        relations: ["biological", "foster"],
      },
    ]);
    expect(tieClashesOf(snapshot, ids.first, [ids.second])).toEqual([]);
    expect(tieClashesOf(snapshot, ids.first, [])).toEqual([]);
  });

  test("the answer holds, and without one the kept family's tie", async () => {
    const { ids, store } = await twoTies();
    const snapshot = await store.snapshot();
    await store.write((tx) => {
      mergeFamilies(
        tx,
        snapshot,
        ids.first,
        [ids.second, ids.third],
        new ChildTies([
          { childId: ids.bernd, parentId: ids.peter, relation: "foster" },
        ])
      );
    });
    const parents = parentsOf(await store.snapshot(), ids.bernd);
    expect(
      new Map(parents.map((link) => [link.parentId, link.relation]))
    ).toEqual(
      new Map([
        [ids.peter, "foster"],
        [ids.maria, "adopted"],
      ])
    );
  });
});
