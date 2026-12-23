import { expect, test } from "bun:test";

import { parseDate } from "../../dates";
import { familyChildren } from "../../schema";
import {
  childrenOf,
  citationsFor,
  displayName,
  parentsOf,
  partnersOf,
} from "../../snapshot";
import type { TreeSnapshot } from "../../snapshot";
import { createBunSqliteTestAdapter } from "../../testing";
import { pairRelatives } from "../../tree-merge/match";
import {
  addChild,
  addCitation,
  addEvent,
  addFamily,
  addPerson,
  addSource,
} from "../commands";
import { duplicateTieClashes, mergeDuplicate } from "../merge-duplicate";
import { openTreeStore } from "../store";
import type { Tx } from "../tx";

const person = (
  tx: Tx,
  given: string,
  surname: string,
  sex: "M" | "F",
  born?: string
) => {
  const id = addPerson(tx, { name: { given, surname }, sex });
  const birth = born
    ? addEvent(tx, { date: parseDate(born), principalId: id, type: "birth" })
    : "";
  return { birth, id };
};

/** The same Anna with husband, son and father, entered twice. */
const setup = async () => {
  const store = await openTreeStore(createBunSqliteTestAdapter());
  const ids = await store.write((tx) => {
    const source = addSource(tx, { title: "Kirchenbuch" });
    const enter = (born: string, wed: string, other: string) => {
      const anna = person(tx, "Anna", "Meier", "F", born);
      const johann = person(tx, "Johann", "Schulz", "M");
      const karl = person(tx, "Karl", "Schulz", "M", "1880");
      const more = person(tx, other, "Schulz", "F", "1882");
      const georg = person(tx, "Georg", "Meier", "M");
      const union = addFamily(tx, {
        partner1Id: johann.id,
        partner2Id: anna.id,
      });
      addChild(tx, union, karl.id);
      addChild(tx, union, more.id);
      addChild(tx, addFamily(tx, { partner1Id: georg.id }), anna.id);
      const wedding = addEvent(tx, {
        date: parseDate(wed),
        familyId: union,
        type: "marriage",
      });
      addCitation(tx, {
        page: other,
        sourceId: source,
        targets: [{ id: wedding, kind: "event" }],
      });
      return {
        anna: anna.id,
        birth: anna.birth,
        georg: georg.id,
        johann: johann.id,
        karl: karl.id,
        more: more.id,
      };
    };
    return [
      enter("1855", "1879", "Emma"),
      enter("3 MAR 1856", "1879", "Luise"),
    ] as const;
  });
  return { ids, store };
};

test("relatives entered twice are found, the others are not paired", async () => {
  const { ids, store } = await setup();
  const [a, b] = ids;
  const pairs = pairRelatives(await store.snapshot(), a.anna, b.anna);
  expect(pairs.map((pair) => [pair.relation, pair.first, pair.second])).toEqual(
    [
      ["parent", a.georg, b.georg],
      ["partner", a.johann, b.johann],
      ["child", a.karl, b.karl],
    ]
  );
});

test("a person is merged with relatives and families, in one step", async () => {
  const { ids, store } = await setup();
  const [a, b] = ids;
  const before = await store.snapshot();
  const rows = await store.rows();
  await store.write((tx) => {
    mergeDuplicate(tx, rows, {
      eventIds: [b.birth],
      keepId: a.anna,
      otherId: b.anna,
      relatives: [
        { keepId: b.johann, otherId: a.johann },
        { keepId: a.karl, otherId: b.karl },
        { keepId: a.georg, otherId: b.georg },
      ],
    });
  });
  const after = await store.snapshot();
  expect(after.persons.size).toBe(before.persons.size - 4);
  expect(after.families.size).toBe(2);
  expect(partnersOf(after, a.anna).map((link) => link.partnerId)).toEqual([
    b.johann,
  ]);
  expect(parentsOf(after, a.anna).map((link) => link.parentId)).toEqual([
    a.georg,
  ]);
  expect(
    childrenOf(after, a.anna)
      .map((link) => displayName(after, link.childId))
      .toSorted()
  ).toEqual(["Emma Schulz", "Karl Schulz", "Luise Schulz"]);
  // One name, one wedding with the citations of both.
  expect(after.namesByPerson.get(a.anna)).toHaveLength(1);
  const [family] = after.familiesByPartner.get(a.anna) ?? [];
  const weddings = after.eventsByFamily.get(family ?? "") ?? [];
  expect(weddings).toHaveLength(1);
  expect(citationsFor(after, "event", weddings[0]?.id ?? "")).toHaveLength(2);
  // Both births stay, the chosen one leads; Karl's equal births are one.
  expect(after.events.get(a.birth)?.isPrimary).toBe(false);
  expect(after.events.get(b.birth)?.isPrimary).toBe(true);
  expect(after.participationsByPerson.get(a.karl)).toHaveLength(1);

  await store.undo();
  const undone = await store.snapshot();
  expect(undone.persons.size).toBe(before.persons.size);
  expect(undone.families.size).toBe(before.families.size);
  expect(undone.events.size).toBe(before.events.size);
});

test("relatives not named stay who they are", async () => {
  const { ids, store } = await setup();
  const [a, b] = ids;
  const rows = await store.rows();
  await store.write((tx) => {
    mergeDuplicate(tx, rows, {
      keepId: a.anna,
      otherId: b.anna,
      relatives: [],
    });
  });
  const after = await store.snapshot();
  expect(after.families.size).toBe(4);
  expect(partnersOf(after, a.anna)).toHaveLength(2);
  expect(childrenOf(after, a.anna)).toHaveLength(4);
});

test("a parent recorded alone joins the couple of the same child", async () => {
  const store = await openTreeStore(createBunSqliteTestAdapter());
  const [first, second, karl, twin] = await store.write((tx) => {
    const anna = person(tx, "Anna", "Meier", "F").id;
    const again = person(tx, "Anna", "Meier", "F").id;
    const johann = person(tx, "Johann", "Schulz", "M").id;
    const child = person(tx, "Karl", "Schulz", "M").id;
    const other = person(tx, "Karl", "Schulz", "M").id;
    addChild(tx, addFamily(tx, { partner1Id: anna }), child);
    addChild(
      tx,
      addFamily(tx, { partner1Id: johann, partner2Id: again }),
      other
    );
    return [anna, again, child, other] as const;
  });
  const rows = await store.rows();
  await store.write((tx) => {
    mergeDuplicate(tx, rows, {
      keepId: first,
      otherId: second,
      relatives: [{ keepId: karl, otherId: twin }],
    });
  });
  const after = await store.snapshot();
  expect(after.families.size).toBe(1);
  expect(parentsOf(after, karl)).toHaveLength(2);
});

test("two wives without a known name are not taken for one", async () => {
  const store = await openTreeStore(createBunSqliteTestAdapter());
  const [first, second] = await store.write((tx) =>
    ["Schulz", "Becker"].map((surname) => {
      const karl = person(tx, "Karl", "Meier", "M").id;
      const wife = person(tx, "N. N.", surname, "F").id;
      addFamily(tx, { partner1Id: karl, partner2Id: wife });
      return karl;
    })
  );
  expect(
    pairRelatives(await store.snapshot(), first ?? "", second ?? "")
  ).toEqual([]);
});

test("a chosen date leads also where the record kept had it already", async () => {
  const store = await openTreeStore(createBunSqliteTestAdapter());
  const [first, second, exact, chosen] = await store.write((tx) => {
    const anna = person(tx, "Anna", "Meier", "F", "1856");
    const again = person(tx, "Anna", "Meier", "F", "3 MAR 1856");
    const further = addEvent(tx, {
      date: parseDate("3 MAR 1856"),
      principalId: anna.id,
      type: "birth",
    });
    return [anna.id, again.id, further, again.birth] as const;
  });
  const rows = await store.rows();
  await store.write((tx) => {
    mergeDuplicate(tx, rows, {
      eventIds: [chosen],
      keepId: first,
      otherId: second,
      relatives: [],
    });
  });
  const after = await store.snapshot();
  expect(after.participationsByPerson.get(first)).toHaveLength(2);
  expect(
    [...after.events.values()]
      .filter((event) => event.isPrimary)
      .map((event) => event.id)
  ).toEqual([exact]);
});

test("a child of the father alone gets no mother by the merge", async () => {
  const store = await openTreeStore(createBunSqliteTestAdapter());
  const ids = await store.write((tx) => {
    const father = person(tx, "Johann", "Schulz", "M").id;
    const again = person(tx, "Johann", "Schulz", "M").id;
    const anna = person(tx, "Anna", "Meier", "F").id;
    const karl = person(tx, "Karl", "Schulz", "M").id;
    const twin = person(tx, "Karl", "Schulz", "M").id;
    const emma = person(tx, "Emma", "Schulz", "F").id;
    const alone = addFamily(tx, { partner1Id: father });
    addChild(tx, alone, karl);
    addChild(tx, alone, emma);
    addChild(tx, addFamily(tx, { partner1Id: again, partner2Id: anna }), twin);
    return { again, anna, emma, father, karl, twin };
  });
  const rows = await store.rows();
  await store.write((tx) => {
    mergeDuplicate(tx, rows, {
      keepId: ids.father,
      otherId: ids.again,
      relatives: [{ keepId: ids.karl, otherId: ids.twin }],
    });
  });
  const after = await store.snapshot();
  const parentIds = (id: string) =>
    parentsOf(after, id).map((link) => link.parentId);
  expect(parentIds(ids.emma)).toEqual([ids.father]);
  expect(parentIds(ids.karl).toSorted()).toEqual(
    [ids.father, ids.anna].toSorted()
  );
});

const familyOf = (snapshot: TreeSnapshot, childId: string) =>
  snapshot.familiesByChild.get(childId)?.[0];

test("a child told in two ways is asked about, and the answer holds", async () => {
  const { ids, store } = await setup();
  const [a, b] = ids;
  const start = await store.snapshot();
  await store.write((tx) => {
    tx.update(familyChildren, familyOf(start, b.karl)?.id ?? "", {
      relationToPartner1: "adopted",
    });
  });
  const merge = {
    keepId: a.anna,
    otherId: b.anna,
    relatives: [
      { keepId: a.johann, otherId: b.johann },
      { keepId: a.karl, otherId: b.karl },
    ],
  };
  const rows = await store.rows();
  const clashes = duplicateTieClashes(rows, await store.snapshot(), merge);
  expect(clashes).toHaveLength(1);
  expect(clashes[0]).toMatchObject({ childId: a.karl, parentId: a.johann });
  expect(clashes[0]?.relations.toSorted()).toEqual(["adopted", "biological"]);

  await store.write((tx) => {
    mergeDuplicate(tx, rows, {
      ...merge,
      ties: [{ childId: a.karl, parentId: a.johann, relation: "adopted" }],
    });
  });
  const after = parentsOf(await store.snapshot(), a.karl);
  expect(after.find((link) => link.parentId === a.johann)?.relation).toBe(
    "adopted"
  );
  expect(after.find((link) => link.parentId === a.anna)?.relation).toBe(
    "biological"
  );
});

type Tie = "adopted" | "biological" | "step";

/**
 * Otto entered twice, with Paul as a child of each: in a family with Rosa
 * and, once or twice, in one where Otto stands alone.
 */
const twoOttos = async (couple: [Tie, Tie], alone: Tie[], again?: Tie) => {
  const store = await openTreeStore(createBunSqliteTestAdapter());
  const ids = await store.write((tx) => {
    const otto = person(tx, "Otto", "Kern", "M").id;
    const second = person(tx, "Otto", "Kern", "M").id;
    const rosa = person(tx, "Rosa", "Kern", "F").id;
    const paul = person(tx, "Paul", "Kern", "M").id;
    const union = addFamily(tx, { partner1Id: otto, partner2Id: rosa });
    addChild(tx, union, paul, {
      relationToPartner1: couple[0],
      relationToPartner2: couple[1],
    });
    if (again) {
      const twice = addFamily(tx, { partner1Id: second, partner2Id: rosa });
      addChild(tx, twice, paul, { relationToPartner1: again });
    }
    for (const tie of alone) {
      addChild(tx, addFamily(tx, { partner1Id: second }), paul, {
        relationToPartner1: tie,
      });
    }
    return { otto, paul, rosa, second };
  });
  const merge = { keepId: ids.otto, otherId: ids.second, relatives: [] };
  return {
    clashes: duplicateTieClashes(
      await store.rows(),
      await store.snapshot(),
      merge
    ),
    ids,
    mergeWith: async (relation: Tie) => {
      const rows = await store.rows();
      await store.write((tx) => {
        mergeDuplicate(tx, rows, {
          ...merge,
          ties: [{ childId: ids.paul, parentId: ids.otto, relation }],
        });
      });
      const after = await store.snapshot();
      return after.familiesByChild
        .get(ids.paul)
        ?.map((row) => [row.relationToPartner1, row.relationToPartner2]);
    },
    store,
  };
};

test.each(["adopted", "biological"] as const)(
  "which families are one does not hang on the answer: %s",
  async (answer) => {
    const { clashes, ids, mergeWith } = await twoOttos(
      ["biological", "biological"],
      ["biological"],
      "adopted"
    );
    expect(clashes).toHaveLength(1);
    expect(clashes[0]).toMatchObject({
      childId: ids.paul,
      parentId: ids.otto,
    });
    expect(await mergeWith(answer)).toEqual([[answer, "biological"]]);
  }
);

test("a parent recorded alone with another tie is asked about too", async () => {
  const { clashes, mergeWith } = await twoOttos(
    ["biological", "biological"],
    ["adopted"]
  );
  expect(clashes.map((clash) => clash.relations)).toEqual([
    ["biological", "adopted"],
  ]);
  expect(await mergeWith("adopted")).toEqual([["adopted", "biological"]]);
});

test("a parent alone who agrees with the couple asks nothing", async () => {
  const { clashes, mergeWith } = await twoOttos(
    ["adopted", "adopted"],
    ["adopted"]
  );
  expect(clashes).toEqual([]);
  expect(await mergeWith("adopted")).toEqual([["adopted", "adopted"]]);
});

test("the family with a step-parent stays apart from the one of the birth", async () => {
  const { clashes, mergeWith } = await twoOttos(
    ["biological", "step"],
    ["biological"]
  );
  expect(clashes).toEqual([]);
  expect(await mergeWith("biological")).toHaveLength(2);
});

test("a parent asked about before becoming one with their other record", async () => {
  const store = await openTreeStore(createBunSqliteTestAdapter());
  const ids = await store.write((tx) => {
    const otto = person(tx, "Otto", "Kern", "M").id;
    const second = person(tx, "Otto", "Kern", "M").id;
    const paul = person(tx, "Paul", "Kern", "M").id;
    const twin = person(tx, "Paul", "Kern", "M").id;
    const family = addFamily(tx, { partner1Id: second });
    addChild(tx, family, paul);
    addChild(tx, family, twin, { relationToPartner1: "foster" });
    return { otto, paul, second, twin };
  });
  const merge = {
    keepId: ids.otto,
    otherId: ids.second,
    relatives: [{ keepId: ids.paul, otherId: ids.twin }],
  };
  const rows = await store.rows();
  const clashes = duplicateTieClashes(rows, await store.snapshot(), merge);
  expect(clashes).toEqual([
    {
      childId: ids.paul,
      parentId: ids.otto,
      relations: ["biological", "foster"],
    },
  ]);
  await store.write((tx) => {
    mergeDuplicate(tx, rows, {
      ...merge,
      ties: [{ childId: ids.paul, parentId: ids.otto, relation: "foster" }],
    });
  });
  expect(
    parentsOf(await store.snapshot(), ids.paul).map((link) => link.relation)
  ).toEqual(["foster"]);
});

test("an answer leaves what another family says of the child alone", async () => {
  const { store, ...tree } = await twoOttos(
    ["biological", "biological"],
    [],
    "adopted"
  );
  const { ids } = tree;
  await store.write((tx) => {
    const maria = person(tx, "Maria", "Kern", "F").id;
    const later = addFamily(tx, { partner1Id: ids.otto, partner2Id: maria });
    addChild(tx, later, ids.paul, {
      relationToPartner1: "adopted",
      relationToPartner2: "adopted",
    });
  });
  const relations = await tree.mergeWith("biological");
  expect(relations?.toSorted()).toEqual([
    ["adopted", "adopted"],
    ["biological", "biological"],
  ]);
});
