import { describe, expect, test } from "bun:test";

import { parseDate } from "../../dates";
import { keptDetails } from "../../gedcom/kept";
import { posterDesigns } from "../../schema";
import {
  childrenOf,
  citationsFor,
  eventsOfPerson,
  partnersOf,
} from "../../snapshot";
import { createBunSqliteTestAdapter } from "../../testing";
import { ChildTies } from "../child-ties";
import {
  addAssociation,
  addChild,
  addCitation,
  addEvent,
  addFamily,
  addPerson,
  addSource,
  deletePerson,
  linkCitation,
  updatePerson,
} from "../commands";
import {
  canMergePersons,
  mergedPairOf,
  mergePersons,
  personWeight,
} from "../merge";
import { META_KEYS } from "../meta-keys";
import { openTreeStore } from "../store";

const setup = async () => {
  let clock = 1_700_000_000_000;
  const store = await openTreeStore(createBunSqliteTestAdapter(), {
    name: "Test",
    now: () => {
      clock += 1000;
      return clock;
    },
  });
  // The same Anna twice: once as a wife and mother, once from a baptism
  // entry that also names her as a child of her parents.
  const ids = await store.write((tx) => {
    const husband = addPerson(tx, { name: { given: "Johann" }, sex: "M" });
    const anna = addPerson(tx, {
      name: { given: "Anna", surname: "Meier" },
      sex: "F",
    });
    const child = addPerson(tx, { name: { given: "Karl" } });
    const marriage = addFamily(tx, { partner1Id: husband, partner2Id: anna });
    addChild(tx, marriage, child);
    const source = addSource(tx, { title: "Kirchenbuch Lindenau" });
    const baptism = addCitation(tx, {
      page: "S. 12",
      sourceId: source,
      targets: [{ id: anna, kind: "person" }],
    });

    const duplicate = addPerson(tx, {
      name: { given: "Anna Maria", surname: "Schäfer" },
    });
    const father = addPerson(tx, { name: { given: "Georg" }, sex: "M" });
    const parents = addFamily(tx, { partner1Id: father });
    addChild(tx, parents, duplicate);
    addEvent(tx, {
      date: parseDate("1743"),
      principalId: duplicate,
      type: "birth",
    });
    linkCitation(tx, baptism, { id: duplicate, kind: "person" });
    tx.setMeta(META_KEYS.homePersonId, duplicate);
    return { anna, child, duplicate, husband };
  });
  return { ids, store };
};

describe("mergePersons", () => {
  test("moves everything to the person that stays", async () => {
    const { ids, store } = await setup();
    const before = await store.snapshot();
    expect(personWeight(before, ids.anna)).toBeGreaterThan(0);
    await store.write((tx) => {
      mergePersons(tx, before, ids.anna, ids.duplicate, new ChildTies());
    });
    const after = await store.snapshot();
    expect(after.persons.has(ids.duplicate)).toBe(false);
    expect(
      (after.namesByPerson.get(ids.anna) ?? []).map((name) => [
        name.given,
        name.isPrimary,
      ])
    ).toEqual([
      ["Anna", true],
      ["Anna Maria", false],
    ]);
    expect(after.participationsByPerson.get(ids.anna)).toHaveLength(1);
    expect(after.familiesByChild.get(ids.anna)).toHaveLength(1);
    expect(partnersOf(after, ids.anna).map((link) => link.partnerId)).toEqual([
      ids.husband,
    ]);
    expect(childrenOf(after, ids.anna)).toHaveLength(1);
    // The finding cited both records: it is linked once afterwards.
    expect(citationsFor(after, "person", ids.anna)).toHaveLength(1);
    expect(after.meta.get(META_KEYS.homePersonId)).toBe(ids.anna);
  });

  test("the person that stays answers to both identities", async () => {
    const { ids, store } = await setup();
    await store.write((tx) => {
      updatePerson(tx, ids.duplicate, {
        extensions: [{ tag: "_FSFTID", value: "LZ12-ABC" }],
        uid: "uid-from-a-file",
      });
    });
    const withUid = await store.snapshot();
    await store.write((tx) => {
      mergePersons(tx, withUid, ids.anna, ids.duplicate, new ChildTies());
    });
    const after = await store.snapshot();
    const kept = after.persons.get(ids.anna);
    expect(kept?.uid).toBeNull();
    expect(kept?.extensions).toEqual([
      { read: true, tag: "UID", value: "uid-from-a-file" },
      { tag: "_FSFTID", value: "LZ12-ABC" },
    ]);
    // The further identity is read, not a detail Urahn merely keeps.
    expect(keptDetails(after)).toEqual({ _FSFTID: 1 });
  });

  test("the citations of a shared parentage stay at the row that is kept", async () => {
    const { ids, store } = await setup();
    const { citation } = await store.write((tx) => {
      const parents = addFamily(tx, {});
      addChild(tx, parents, ids.anna);
      const cited = addChild(tx, parents, ids.duplicate);
      const source = addSource(tx, { title: "Kirchenbuch Lindenau" });
      return {
        citation: addCitation(tx, {
          sourceId: source,
          targets: [{ id: cited, kind: "family_child" }],
        }),
      };
    });
    const before = await store.snapshot();
    await store.write((tx) => {
      mergePersons(tx, before, ids.anna, ids.duplicate, new ChildTies());
    });
    const after = await store.snapshot();
    const links = after.citationLinksByCitation.get(citation) ?? [];
    expect(links).toHaveLength(1);
    const kept = (after.familiesByChild.get(ids.anna) ?? []).map(
      (link) => link.id
    );
    expect(kept).toContain(links[0]?.targetId ?? "");
  });

  test("keeps the line of each: one as the line, the other as a fact", async () => {
    const { ids, store } = await setup();
    await store.write((tx) => {
      updatePerson(tx, ids.anna, { lineage: "Hamburg" });
      updatePerson(tx, ids.duplicate, { lineage: "Altona" });
    });
    const before = await store.snapshot();
    await store.write((tx) => {
      mergePersons(tx, before, ids.anna, ids.duplicate, new ChildTies());
    });
    const after = await store.snapshot();
    expect(after.persons.get(ids.anna)?.lineage).toBe("Hamburg");
    const facts = eventsOfPerson(after, ids.anna)
      .map(({ event }) => event)
      .filter((event) => event.customLabel === "Lineage");
    expect(facts.map((event) => event.value)).toEqual(["Altona"]);
  });

  test("is one step to undo", async () => {
    const { ids, store } = await setup();
    const before = await store.snapshot();
    await store.write((tx) => {
      mergePersons(tx, before, ids.anna, ids.duplicate, new ChildTies());
    });
    expect(await store.undo()).toBe(true);
    const restored = await store.snapshot();
    expect(restored.persons.has(ids.duplicate)).toBe(true);
    expect(restored.namesByPerson.get(ids.anna)).toHaveLength(1);
    expect(restored.familiesByChild.get(ids.duplicate)).toHaveLength(1);
    // Project settings are not part of the change history: home stays put.
    expect(restored.meta.get(META_KEYS.homePersonId)).toBe(ids.anna);
  });

  test("refuses to merge a person with itself", async () => {
    const { ids, store } = await setup();
    const snapshot = await store.snapshot();
    const merging = store.write((tx) => {
      mergePersons(tx, snapshot, ids.anna, ids.anna, new ChildTies());
    });
    let message = "";
    try {
      await merging;
    } catch (error) {
      message = error instanceof Error ? error.message : "";
    }
    expect(message).toContain("two different");
  });

  test("refuses to merge a parent with their child", async () => {
    const { ids, store } = await setup();
    const snapshot = await store.snapshot();
    expect(canMergePersons(snapshot, ids.child, ids.anna)).toBe(false);
    expect(canMergePersons(snapshot, ids.anna, ids.anna)).toBe(false);
    expect(canMergePersons(snapshot, ids.anna, ids.duplicate)).toBe(true);
    let message = "";
    try {
      await store.write((tx) => {
        mergePersons(tx, snapshot, ids.child, ids.anna, new ChildTies());
      });
    } catch (error) {
      message = error instanceof Error ? error.message : "";
    }
    expect(message).toContain("parent with their child");
    const after = await store.snapshot();
    expect(after.persons.has(ids.anna)).toBe(true);
  });

  test("refuses to merge a grandparent with their grandchild", async () => {
    const { ids, store } = await setup();
    const grandchild = await store.write((tx) => {
      const child = addPerson(tx, { name: { given: "Emil" } });
      addChild(tx, addFamily(tx, { partner1Id: ids.child }), child);
      return child;
    });
    const snapshot = await store.snapshot();
    expect(canMergePersons(snapshot, ids.anna, grandchild)).toBe(false);
    expect(canMergePersons(snapshot, grandchild, ids.anna)).toBe(false);
    expect(canMergePersons(snapshot, grandchild, ids.duplicate)).toBe(true);
  });

  test("ties move over; one that would name the person itself is dropped", async () => {
    const { ids, store } = await setup();
    const godson = await store.write((tx) => {
      const boy = addPerson(tx, { name: { given: "Paul" } });
      addAssociation(tx, boy, {
        associateId: ids.duplicate,
        role: "godparent",
      });
      addAssociation(tx, boy, { associateId: ids.anna, role: "godparent" });
      addAssociation(tx, ids.anna, { associateId: ids.duplicate });
      return boy;
    });
    const snapshot = await store.snapshot();
    await store.write((tx) => {
      mergePersons(tx, snapshot, ids.anna, ids.duplicate, new ChildTies());
    });
    const after = await store.snapshot();
    expect(after.associationsByPerson.get(godson)).toMatchObject([
      { associateId: ids.anna, role: "godparent" },
    ]);
    expect(after.associationsByPerson.get(ids.anna)).toBeUndefined();
  });

  test("deleting a person takes their ties on both sides", async () => {
    const { ids, store } = await setup();
    await store.write((tx) => {
      addAssociation(tx, ids.anna, { associateId: ids.husband });
      addAssociation(tx, ids.child, { associateId: ids.anna });
    });
    await store.write((tx) => {
      deletePerson(tx, ids.anna);
    });
    const after = await store.snapshot();
    expect(after.associationsByPerson.size).toBe(0);
  });
});

const design = (personId: string, part: "ancestors" | "everyone") => ({
  kind: "tree",
  part,
  personId,
  settings: {},
});

/** Marks a person and leaves them out, as a value and as a key. */
const settingsOf = (id: string) => ({
  person: {
    left: {
      branches: [{ personId: id, way: "down" }],
      families: { [id]: "none" },
    },
  },
  poster: { mark: id },
});

describe("kept designs", () => {
  test("a design goes along to the person who is kept", async () => {
    const { ids, store } = await setup();
    const id = await store.write((tx) =>
      tx.insert(posterDesigns, design(ids.duplicate, "ancestors"))
    );
    const before = await store.snapshot();
    await store.write((tx) => {
      mergePersons(tx, before, ids.anna, ids.duplicate, new ChildTies());
    });
    const after = await store.designs();
    expect(after.get(id)?.personId).toBe(ids.anna);
  });

  test("a design that marks or leaves out who is merged means who is kept", async () => {
    const { ids, store } = await setup();
    const marking = await store.write((tx) =>
      tx.insert(posterDesigns, {
        ...design("someone", "everyone"),
        settings: settingsOf(ids.duplicate),
      })
    );
    const before = await store.snapshot();
    await store.write((tx) => {
      mergePersons(tx, before, ids.anna, ids.duplicate, new ChildTies());
    });
    const after = await store.designs();
    expect(after.get(marking)?.settings).toEqual(settingsOf(ids.anna));
    expect(after.get(marking)?.personId).toBe("someone");
    await store.undo();
    const undone = await store.designs();
    expect(undone.get(marking)?.settings).toEqual(settingsOf(ids.duplicate));
  });

  test("a deleted person takes their posters, not those of everyone", async () => {
    const { ids, store } = await setup();
    const everyone = await store.write((tx) => {
      tx.insert(posterDesigns, design(ids.anna, "ancestors"));
      return tx.insert(posterDesigns, design(ids.anna, "everyone"));
    });
    await store.write((tx) => {
      deletePerson(tx, ids.anna);
    });
    const after = await store.designs();
    expect([...after.keys()]).toEqual([everyone]);
    await store.undo();
    const undone = await store.designs();
    expect(undone.size).toBe(2);
  });
});

describe("mergedPairOf", () => {
  test("the fuller record stays, whichever comes first", async () => {
    const { ids, store } = await setup();
    const snapshot = await store.snapshot();
    const pair = { keepId: ids.anna, otherId: ids.child };
    expect(personWeight(snapshot, ids.anna)).toBeGreaterThan(
      personWeight(snapshot, ids.child)
    );
    expect(mergedPairOf(snapshot, ids.anna, ids.child)).toEqual(pair);
    expect(mergedPairOf(snapshot, ids.child, ids.anna)).toEqual(pair);
  });

  test("on a tie the first stays", async () => {
    const { store } = await setup();
    const [a, b] = await store.write((tx) => [
      addPerson(tx, { name: { given: "Anna" } }),
      addPerson(tx, { name: { given: "Anna" } }),
    ]);
    const snapshot = await store.snapshot();
    expect(mergedPairOf(snapshot, a, b).keepId).toBe(a);
    expect(mergedPairOf(snapshot, b, a).keepId).toBe(b);
  });
});
