import { describe, expect, test } from "bun:test";

import { parseDate } from "../../dates";
import { exportGedcom } from "../../gedcom";
import { importGedcom } from "../../gedcom/import/index.ts";
import { families, familyChildren, personNames, persons } from "../../schema";
import {
  deathOf,
  displayName,
  eventsOfPerson,
  parentsOf,
} from "../../snapshot";
import type { TreeSnapshot } from "../../snapshot";
import {
  addChild,
  addEvent,
  addFamily,
  addName,
  addPartner,
  addPerson,
  addSource,
  addCitation,
  deleteCitation,
  deleteEvent,
  deletePerson,
  removeChild,
  updateEvent,
} from "../../store/commands";
import { openTreeStore } from "../../store/store";
import type { TreeStore } from "../../store/store";
import { createBunSqliteTestAdapter } from "../../testing";
import { baseFor, fileStandOf, newStand, recordKey } from "../base";
import { readIncoming } from "../incoming";
import { pairPersons } from "../match";
import { planMerge, writeMerge } from "../plan";
import { exportStand, keepStand, storedBases } from "../remember";
import { compareWithBase } from "../three-way";

const NOW = 1_700_000_000_000;

const openStore = async (): Promise<TreeStore> => {
  let clock = NOW;
  return await openTreeStore(createBunSqliteTestAdapter(), {
    name: "Test",
    now: () => {
      clock += 1000;
      return clock;
    },
  });
};

/** Johann and Anna Meier with their son Karl, each with a birth. */
const family = async (): Promise<TreeStore> => {
  const store = await openStore();
  await store.write((tx) => {
    const johann = addPerson(tx, {
      name: { given: "Johann", surname: "Meier" },
      sex: "M",
    });
    const anna = addPerson(tx, {
      name: { given: "Anna", surname: "Meier" },
      sex: "F",
    });
    const karl = addPerson(tx, {
      name: { given: "Karl", surname: "Meier" },
      sex: "M",
    });
    const marriage = addFamily(tx, { partner1Id: johann, partner2Id: anna });
    addChild(tx, marriage, karl);
    addEvent(tx, {
      date: parseDate("1850"),
      principalId: johann,
      type: "birth",
    });
    addEvent(tx, { date: parseDate("1852"), principalId: anna, type: "birth" });
    addEvent(tx, { date: parseDate("1880"), principalId: karl, type: "birth" });
  });
  return store;
};

const idOf = (snapshot: TreeSnapshot, name: string): string => {
  const found = [...snapshot.persons.keys()].find(
    (id) => displayName(snapshot, id) === name
  );
  if (!found) {
    throw new Error(`no person named ${name}`);
  }
  return found;
};

const birthYears = (snapshot: TreeSnapshot, name: string): string[] =>
  eventsOfPerson(snapshot, idOf(snapshot, name))
    .filter(({ event }) => event.type === "birth")
    .map(({ event }) => event.dateValue ?? "")
    .toSorted();

const birthOf = (snapshot: TreeSnapshot, name: string): string => {
  const birth = eventsOfPerson(snapshot, idOf(snapshot, name)).find(
    ({ event }) => event.type === "birth"
  );
  if (!birth) {
    throw new Error(`no birth of ${name}`);
  }
  return birth.event.id;
};

/**
 * The tree here, written to a file with a stand, and a copy made from that
 * file that someone kept working on.
 */
const sharedStand = async (before?: (store: TreeStore) => Promise<void>) => {
  const here = await family();
  await before?.(here);
  const snapshot = await here.snapshot();
  const stand = await exportStand(here);
  const { bytes } = exportGedcom(snapshot, { stand, version: "7.0" });
  await keepStand(here, stand, snapshot, NOW);
  const copy = await openStore();
  await importGedcom({ store: copy }, bytes);
  return { copy, here };
};

/** Merges the copy, written with a stand of its own, into the tree here. */
const mergeBack = async (
  here: TreeStore,
  copy: TreeStore,
  keep: ReadonlySet<string> = new Set()
) => {
  const theirs = await copy.snapshot();
  const stand = newStand(await storedBases(copy));
  const { bytes } = exportGedcom(theirs, { stand, version: "7.0" });
  const ours = await here.snapshot();
  const incoming = await readIncoming(null, bytes, { now: NOW });
  const base = baseFor(
    await storedBases(here),
    fileStandOf(incoming.reading.header)
  );
  if (!base) {
    throw new Error("the file's base is not known here");
  }
  const comparison = compareWithBase(ours, incoming.snapshot, base);
  const plan = planMerge(ours, incoming, {
    base: comparison,
    fileSource: null,
    keep,
    pairs: pairPersons(ours, incoming.snapshot),
  });
  await here.write((tx) => {
    writeMerge(tx, plan);
  });
  return { after: await here.snapshot(), comparison, plan };
};

/** Kim Meier, living, whose earlier name the file does not pass on. */
const withKim = async (store: TreeStore): Promise<void> => {
  await store.write((tx) => {
    const kim = addPerson(tx, {
      name: { given: "Kim", surname: "Meier" },
      sex: "F",
    });
    addName(tx, kim, { given: "Tim", surname: "Meier" });
    addEvent(tx, {
      date: parseDate("1990"),
      principalId: kim,
      type: "birth",
    });
    addEvent(tx, { principalId: kim, type: "gender_change" });
  });
};

/** Emil is the son of Frieda, who stands first, and adopted by Otto. */
const withFrieda = async (store: TreeStore): Promise<void> => {
  await store.write((tx) => {
    const [frieda, otto, emil] = (
      [
        ["Frieda", "F"],
        ["Otto", "M"],
        ["Emil", "M"],
      ] as const
    ).map(([given, sex]) =>
      addPerson(tx, { name: { given, surname: "Kern" }, sex })
    );
    if (!(frieda && otto && emil)) {
      throw new Error("three persons");
    }
    const couple = addFamily(tx, { partner1Id: frieda, partner2Id: otto });
    addChild(tx, couple, emil, {
      relationToPartner1: "biological",
      relationToPartner2: "adopted",
    });
  });
};

const tiesOf = (snapshot: TreeSnapshot, child: string) =>
  Object.fromEntries(
    parentsOf(snapshot, idOf(snapshot, child)).map((link) => [
      displayName(snapshot, link.parentId),
      link.relation,
    ])
  );

const familyOf = (snapshot: TreeSnapshot, partner: string): string => {
  const [id] = snapshot.familiesByPartner.get(idOf(snapshot, partner)) ?? [];
  if (!id) {
    throw new Error(`no family of ${partner}`);
  }
  return id;
};

const childLinksIn = (snapshot: TreeSnapshot) =>
  snapshot.childrenByFamily.get(familyOf(snapshot, "Johann Meier")) ?? [];

const childrenIn = (snapshot: TreeSnapshot): string[] =>
  childLinksIn(snapshot).map(({ childId }) => displayName(snapshot, childId));

const takeOut = async (store: TreeStore, child: string): Promise<void> => {
  const snapshot = await store.snapshot();
  const link = childLinksIn(snapshot).find(
    ({ childId }) => childId === idOf(snapshot, child)
  );
  await store.write((tx) => {
    removeChild(tx, link?.id ?? "");
  });
};

describe("merging with a shared base (D-115)", () => {
  test("a file Urahn writes in full names its stand, and its copy keeps it", async () => {
    const { copy, here } = await sharedStand();
    const [ours] = await storedBases(here);
    const [theirs] = await storedBases(copy);
    expect(ours?.stand).toBeString();
    expect(theirs?.stand).toBe(ours?.stand ?? "");
    expect(theirs?.records).toEqual(ours?.records ?? {});
  });

  test("keeping a stand leaves nothing to undo or to save", async () => {
    const here = await family();
    const before = await here.changesSince(0);
    const depth = await here.undoDepth();
    await keepStand(here, await exportStand(here), await here.snapshot(), NOW);
    const after = await here.changesSince(0);
    expect(await here.undoDepth()).toBe(depth);
    expect(after.count).toBe(before.count);
  });

  test("a file without living persons names no stand", async () => {
    const here = await family();
    const snapshot = await here.snapshot();
    const stand = newStand([]);
    const { bytes } = exportGedcom(snapshot, {
      excludeLiving: true,
      stand,
      version: "7.0",
    });
    const incoming = await readIncoming(null, bytes, { now: NOW });
    expect(fileStandOf(incoming.reading.header)).toBeNull();
  });

  test("a death taken out in the file leaves nobody dead without one", async () => {
    const dies = async (store: TreeStore): Promise<void> => {
      const snapshot = await store.snapshot();
      const karl = idOf(snapshot, "Karl Meier");
      await store.write((tx) => {
        addEvent(tx, { principalId: karl, type: "death" });
        tx.update(persons, karl, { isLiving: false });
      });
    };
    const { copy, here } = await sharedStand(dies);
    const theirs = await copy.snapshot();
    const karl = idOf(theirs, "Karl Meier");
    await copy.write((tx) => {
      deleteEvent(tx, deathOf(theirs, karl)?.id ?? "");
      tx.update(persons, karl, { isLiving: null });
    });
    const ours = await here.snapshot();
    await here.write((tx) => {
      updateEvent(tx, birthOf(ours, "Karl Meier"), { date: parseDate("1881") });
    });
    const { after } = await mergeBack(here, copy);
    const merged = idOf(after, "Karl Meier");
    expect(deathOf(after, merged)).toBeUndefined();
    expect(after.persons.get(merged)?.isLiving).toBeNull();
    expect(birthYears(after, "Karl Meier")).toEqual(["1881"]);
  });

  test("a change made only in the file is taken, the old value goes", async () => {
    const { copy, here } = await sharedStand();
    const theirs = await copy.snapshot();
    await copy.write((tx) => {
      updateEvent(tx, birthOf(theirs, "Karl Meier"), {
        date: parseDate("1881"),
      });
      deleteEvent(tx, birthOf(theirs, "Anna Meier"));
    });
    const { after, plan } = await mergeBack(here, copy);
    expect(birthYears(after, "Karl Meier")).toEqual(["1881"]);
    expect(birthYears(after, "Anna Meier")).toEqual([]);
    expect(birthYears(after, "Johann Meier")).toEqual(["1850"]);
    expect(plan.removedFrom.size).toBe(2);
  });

  test("a change made only here stays, the file does not bring the old value back", async () => {
    const { copy, here } = await sharedStand();
    const ours = await here.snapshot();
    await here.write((tx) => {
      updateEvent(tx, birthOf(ours, "Johann Meier"), {
        date: parseDate("1851"),
      });
    });
    const { after, comparison } = await mergeBack(here, copy);
    expect(comparison.ours.size).toBe(1);
    expect(birthYears(after, "Johann Meier")).toEqual(["1851"]);
  });

  test("a change on both sides keeps both values", async () => {
    const { copy, here } = await sharedStand();
    const ours = await here.snapshot();
    const theirs = await copy.snapshot();
    await here.write((tx) => {
      updateEvent(tx, birthOf(ours, "Karl Meier"), {
        date: parseDate("1879"),
      });
    });
    await copy.write((tx) => {
      updateEvent(tx, birthOf(theirs, "Karl Meier"), {
        date: parseDate("1881"),
      });
    });
    const { after } = await mergeBack(here, copy);
    expect(birthYears(after, "Karl Meier")).toEqual(["1879", "1881"]);
  });

  test("a person deleted only in the file goes here, unless kept", async () => {
    const { copy, here } = await sharedStand();
    const theirs = await copy.snapshot();
    await copy.write((tx) => {
      deletePerson(tx, idOf(theirs, "Karl Meier"));
    });
    const karl = idOf(await here.snapshot(), "Karl Meier");
    const kept = await mergeBack(here, copy, new Set([karl]));
    expect(kept.after.persons.has(karl)).toBe(true);
    expect(kept.plan.removals.persons).toEqual([]);

    // Kept, he stays the child of his parents.
    expect(kept.plan.removals.children).toEqual([]);
    expect(
      [...kept.after.childrenByFamily.values()]
        .flat()
        .map((link) => link.childId)
    ).toContain(karl);

    const gone = await mergeBack(here, copy);
    expect(gone.plan.removals.persons).toEqual([karl]);
    expect(gone.after.persons.has(karl)).toBe(false);
    expect(gone.after.persons.size).toBe(2);
  });

  test("a person deleted only here does not come back", async () => {
    const { copy, here } = await sharedStand();
    const ours = await here.snapshot();
    await here.write((tx) => {
      deletePerson(tx, idOf(ours, "Anna Meier"));
    });
    const { after, comparison, plan } = await mergeBack(here, copy);
    expect(comparison.stayDeleted.size).toBe(1);
    expect(plan.rows.persons).toEqual([]);
    expect(plan.rows.events).toEqual([]);
    expect(plan.rows.families).toEqual([]);
    expect(after.persons.size).toBe(2);
    expect(after.families.size).toBe(1);
  });

  test("of a person changed on both sides each value is as it was changed", async () => {
    const { copy, here } = await sharedStand();
    const ours = await here.snapshot();
    const theirs = await copy.snapshot();
    await here.write((tx) => {
      updateEvent(tx, birthOf(ours, "Anna Meier"), {
        date: parseDate("1853"),
      });
    });
    await copy.write((tx) => {
      addName(tx, idOf(theirs, "Anna Meier"), {
        given: "Anna",
        surname: "Schulz",
      });
    });
    const { after, comparison } = await mergeBack(here, copy);
    const anna = idOf(after, "Anna Meier");
    const annaHere = after.persons.get(anna);
    expect(
      annaHere && comparison.theirs.has(recordKey("person", annaHere))
    ).toBe(false);
    expect(
      (after.namesByPerson.get(anna) ?? []).map((name) => name.surname)
    ).toEqual(["Meier", "Schulz"]);
    // The birth in the file is the one of the base, which was changed here.
    expect(birthYears(after, "Anna Meier")).toEqual(["1853"]);
  });

  test("a date deleted in the copy goes here too, whatever else was changed", async () => {
    for (const isChangedHere of [false, true]) {
      // oxlint-disable-next-line no-await-in-loop -- one pair of trees after the other
      const { copy, here } = await sharedStand();
      // oxlint-disable-next-line no-await-in-loop -- see above
      const [ours, theirs] = [await here.snapshot(), await copy.snapshot()];
      if (isChangedHere) {
        // oxlint-disable-next-line no-await-in-loop -- see above
        await here.write((tx) => {
          addName(tx, idOf(ours, "Anna Meier"), { given: "Änne" });
        });
      }
      // oxlint-disable-next-line no-await-in-loop -- see above
      await copy.write((tx) => {
        updateEvent(tx, birthOf(theirs, "Anna Meier"), { date: null });
      });
      // oxlint-disable-next-line no-await-in-loop -- see above
      const { after } = await mergeBack(here, copy);
      const birth = after.events.get(birthOf(after, "Anna Meier"));
      expect([
        birth?.dateValue,
        birth?.dateSortMin,
        birth?.dateSortMax,
      ]).toEqual([null, null, null]);
      expect(birthYears(after, "Anna Meier")).toEqual([""]);
    }
  });

  test("what either side took out stays out, however often the file comes", async () => {
    const { copy, here } = await sharedStand(async (store) => {
      const snapshot = await store.snapshot();
      await store.write((tx) => {
        for (const given of ["Emil", "Ida"]) {
          const child = addPerson(tx, { name: { given, surname: "Meier" } });
          addChild(tx, familyOf(snapshot, "Johann Meier"), child);
        }
        addName(tx, idOf(snapshot, "Anna Meier"), { given: "Änne" });
      });
    });
    await takeOut(here, "Emil Meier");
    await takeOut(copy, "Ida Meier");
    for (const _ of [1, 2]) {
      // oxlint-disable-next-line no-await-in-loop -- the same file twice
      const { after } = await mergeBack(here, copy);
      expect(childrenIn(after)).toEqual(["Karl Meier"]);
      expect(after.persons.size).toBe(5);
    }
  });

  test("a person both sides changed stays as here where the user says so", async () => {
    const { copy, here } = await sharedStand();
    const [ours, theirs] = [await here.snapshot(), await copy.snapshot()];
    const anna = idOf(ours, "Anna Meier");
    await here.write((tx) => {
      addName(tx, anna, { given: "Änne" });
    });
    await copy.write((tx) => {
      updateEvent(tx, birthOf(theirs, "Anna Meier"), { date: null });
    });
    const { after } = await mergeBack(here, copy, new Set([anna]));
    expect(birthYears(after, "Anna Meier")).toEqual(["1852"]);
  });

  test("a change kept as here stays as it is", async () => {
    const { copy, here } = await sharedStand();
    const theirs = await copy.snapshot();
    await copy.write((tx) => {
      updateEvent(tx, birthOf(theirs, "Karl Meier"), {
        date: parseDate("1881"),
      });
    });
    const karl = idOf(await here.snapshot(), "Karl Meier");
    const { after } = await mergeBack(here, copy, new Set([karl]));
    expect(birthYears(after, "Karl Meier")).toEqual(["1880"]);
  });

  test("a partner the file adds to a family here comes along", async () => {
    const { copy, here } = await sharedStand(async (store) => {
      const snapshot = await store.snapshot();
      await store.write((tx) => {
        addFamily(tx, { partner1Id: idOf(snapshot, "Karl Meier") });
      });
    });
    const theirs = await copy.snapshot();
    const karl = idOf(theirs, "Karl Meier");
    const own = [...theirs.partnersByFamily].find(
      ([, partners]) => partners.length === 1 && partners[0]?.personId === karl
    )?.[0];
    if (!own) {
      throw new Error("no family of Karl alone");
    }
    await copy.write((tx) => {
      const marie = addPerson(tx, {
        name: { given: "Marie", surname: "Koch" },
        sex: "F",
      });
      addPartner(tx, own, marie, 2);
    });
    const { after } = await mergeBack(here, copy);
    const marie = idOf(after, "Marie Koch");
    const karlHere = idOf(after, "Karl Meier");
    const together = [...after.partnersByFamily.values()].some((partners) => {
      const ids = new Set(partners.map((partner) => partner.personId));
      return ids.has(marie) && ids.has(karlHere);
    });
    expect(together).toBe(true);
    expect(after.families.size).toBe(2);
  });

  test("a father the file adds to a mother entered first comes along", async () => {
    const { copy, here } = await sharedStand(async (store) => {
      await store.write((tx) => {
        const berta = addPerson(tx, {
          name: { given: "Berta", surname: "Kern" },
          sex: "F",
        });
        addFamily(tx, { partner1Id: berta });
      });
    });
    const theirs = await copy.snapshot();
    // The file has the mother as WIFE, so the copy has her in place 2.
    await copy.write((tx) => {
      const hugo = addPerson(tx, {
        name: { given: "Hugo", surname: "Kern" },
        sex: "M",
      });
      addPartner(tx, familyOf(theirs, "Berta Kern"), hugo, 1);
    });
    const { after } = await mergeBack(here, copy);
    expect(familyOf(after, "Hugo Kern")).toBe(familyOf(after, "Berta Kern"));
  });

  test("a mother entered first makes no change of an unchanged family", async () => {
    const { copy, here } = await sharedStand(withFrieda);
    const { comparison } = await mergeBack(here, copy);
    expect([...comparison.theirs, ...comparison.ours]).toEqual([]);
  });

  test("a child the file adds is tied to the right parent", async () => {
    const { copy, here } = await sharedStand(withFrieda);
    const theirs = await copy.snapshot();
    await copy.write((tx) => {
      const ida = addPerson(tx, {
        name: { given: "Ida", surname: "Kern" },
        sex: "F",
      });
      addChild(tx, familyOf(theirs, "Otto Kern"), ida, {
        relationToPartner1: "adopted",
        relationToPartner2: "biological",
      });
    });
    const { after } = await mergeBack(here, copy);
    expect(tiesOf(theirs, "Emil Kern")).toEqual({
      "Frieda Kern": "biological",
      "Otto Kern": "adopted",
    });
    expect(tiesOf(after, "Ida Kern")).toEqual({
      "Frieda Kern": "biological",
      "Otto Kern": "adopted",
    });
  });

  test("the kind of union and the tie of a child changed in the file are taken", async () => {
    const { copy, here } = await sharedStand(withFrieda);
    const theirs = await copy.snapshot();
    const couple = familyOf(theirs, "Otto Kern");
    const [link] = theirs.childrenByFamily.get(couple) ?? [];
    await copy.write((tx) => {
      tx.update(families, couple, { type: "civil_union" });
      tx.update(familyChildren, link?.id ?? "", {
        relationToPartner1: "foster",
      });
    });
    const { after } = await mergeBack(here, copy);
    expect(after.families.get(familyOf(after, "Otto Kern"))?.type).toBe(
      "civil_union"
    );
    expect(tiesOf(after, "Emil Kern")).toEqual({
      "Frieda Kern": "biological",
      "Otto Kern": "foster",
    });
  });

  test("when the first name goes, the file's first name comes first", async () => {
    const { copy, here } = await sharedStand(async (store) => {
      const snapshot = await store.snapshot();
      await store.write((tx) => {
        addName(tx, idOf(snapshot, "Anna Meier"), {
          given: "Anna",
          surname: "Schulz",
        });
      });
    });
    const theirs = await copy.snapshot();
    const anna = idOf(theirs, "Anna Meier");
    const names = theirs.namesByPerson.get(anna) ?? [];
    const schulz = names.find((name) => name.surname === "Schulz");
    const meier = names.find((name) => name.surname === "Meier");
    if (!(schulz && meier)) {
      throw new Error("Anna's names are missing");
    }
    await copy.write((tx) => {
      tx.update(personNames, schulz.id, { isPrimary: true });
      tx.remove(personNames, meier.id);
    });
    const { after } = await mergeBack(here, copy);
    const annaHere = idOf(after, "Anna Schulz");
    expect(
      (after.namesByPerson.get(annaHere) ?? []).map(
        (name) => `${name.surname}${name.isPrimary ? "*" : ""}`
      )
    ).toEqual(["Schulz*"]);
  });

  test("a description changed only in the file is taken", async () => {
    const { copy, here } = await sharedStand();
    const theirs = await copy.snapshot();
    await copy.write((tx) => {
      updateEvent(tx, birthOf(theirs, "Karl Meier"), {
        description: "im Pfarrhaus",
      });
    });
    const { after } = await mergeBack(here, copy);
    expect(after.events.get(birthOf(after, "Karl Meier"))?.description).toBe(
      "im Pfarrhaus"
    );
  });

  test("what cited only a person deleted here does not come in", async () => {
    const { copy, here } = await sharedStand(async (store) => {
      const snapshot = await store.snapshot();
      await store.write((tx) => {
        const sourceId = addSource(tx, { title: "Kirchenbuch Hof" });
        addCitation(tx, {
          page: "12",
          sourceId,
          targets: [{ id: birthOf(snapshot, "Anna Meier"), kind: "event" }],
        });
      });
    });
    const ours = await here.snapshot();
    await here.write((tx) => {
      deletePerson(tx, idOf(ours, "Anna Meier"));
      for (const citationId of ours.citations.keys()) {
        deleteCitation(tx, citationId);
      }
    });
    const { after, plan } = await mergeBack(here, copy);
    expect(after.persons.size).toBe(2);
    expect(plan.rows.citations).toEqual([]);
    expect(after.citations.size).toBe(0);
  });

  test("a file sent back unchanged is unchanged, a name it leaves out too", async () => {
    const { copy, here } = await sharedStand(withKim);
    const { after, comparison } = await mergeBack(here, copy);
    expect(comparison.theirs.size).toBe(0);
    expect(
      (after.namesByPerson.get(idOf(after, "Kim Meier")) ?? []).length
    ).toBe(2);
  });

  test("an earlier name the file leaves out stays here", async () => {
    const { copy, here } = await sharedStand(withKim);
    const theirs = await copy.snapshot();
    const kimThere = idOf(theirs, "Kim Meier");
    expect((theirs.namesByPerson.get(kimThere) ?? []).length).toBe(1);
    await copy.write((tx) => {
      updateEvent(tx, birthOf(theirs, "Kim Meier"), {
        date: parseDate("1991"),
      });
    });
    const { after, comparison } = await mergeBack(here, copy);
    const kim = idOf(after, "Kim Meier");
    const kimHere = after.persons.get(kim);
    expect(kimHere && comparison.theirs.has(recordKey("person", kimHere))).toBe(
      true
    );
    expect(birthYears(after, "Kim Meier")).toEqual(["1991"]);
    expect(
      (after.namesByPerson.get(kim) ?? []).map((name) => name.given)
    ).toEqual(["Kim", "Tim"]);
  });
});
