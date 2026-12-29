import { describe, expect, test } from "bun:test";

import { createDemoTree } from "../../demo";
import { exportGedcom, importGedcom } from "../../gedcom";
import { citations, familyPartners, persons } from "../../schema";
import { citationsFor, displayName, eventsOfPerson } from "../../snapshot";
import type { LifeEvent, TreeSnapshot } from "../../snapshot";
import { ChildTies } from "../../store/child-ties";
import {
  addCitation,
  addEvent,
  addFamily,
  addPartner,
  addPerson,
  addSource,
  updateEvent,
} from "../../store/commands";
import { mergePersons } from "../../store/merge";
import { openTreeStore } from "../../store/store";
import type { TreeStore } from "../../store/store";
import { createBunSqliteTestAdapter } from "../../testing";
import { baseFor, fileStandOf, newStand } from "../base";
import { gainsOf } from "../gains";
import { readIncoming } from "../incoming";
import { pairPersons } from "../match";
import { planMerge, writeMerge } from "../plan";
import { exportStand, keepStand, storedBases } from "../remember";
import { compareWithBase } from "../three-way";

const NOW = 1_700_000_000_000;
const encoder = new TextEncoder();

const openStore = async (): Promise<TreeStore> =>
  await openTreeStore(createBunSqliteTestAdapter(), {
    name: "Test",
    now: () => NOW,
  });

const fileWith = (body: string): Uint8Array =>
  encoder.encode(`0 HEAD\n1 GEDC\n2 VERS 5.5.1\n${body}0 TRLR\n`);

const treeWith = async (body: string): Promise<TreeStore> => {
  const store = await openStore();
  await importGedcom({ store }, fileWith(body));
  return store;
};

/** Merges a file into the tree, with the base they share if there is one. */
const merge = async (store: TreeStore, bytes: Uint8Array) => {
  const here = await store.snapshot();
  const incoming = await readIncoming(null, bytes, { now: NOW });
  const base = baseFor(
    await storedBases(store),
    fileStandOf(incoming.reading.header)
  );
  const plan = planMerge(here, incoming, {
    base: base ? compareWithBase(here, incoming.snapshot, base) : null,
    fileSource: null,
    pairs: pairPersons(here, incoming.snapshot),
  });
  await store.write((tx) => {
    writeMerge(tx, plan);
  });
  return { after: await store.snapshot(), gains: gainsOf(here, plan), plan };
};

/** A copy someone else got as a file with a stand, and how it comes back. */
const copyOf = async (here: TreeStore) => {
  const snapshot = await here.snapshot();
  const stand = await exportStand(here);
  const { bytes } = exportGedcom(snapshot, { stand, version: "7.0" });
  await keepStand(here, stand, snapshot, NOW);
  const copy = await openStore();
  await importGedcom({ store: copy }, bytes);
  const back = async (): Promise<Uint8Array> =>
    exportGedcom(await copy.snapshot(), {
      stand: newStand(await storedBases(copy)),
      version: "7.0",
    }).bytes;
  return { back, copy };
};

const KARL =
  "0 @I1@ INDI\n1 NAME Karl /Kern/\n1 SEX M\n1 BIRT\n2 DATE 1 JAN 1850\n";

const baptism = (...names: string[]) =>
  `${KARL}1 CHR\n2 DATE 3 JAN 1850\n${names.map((name) => `2 _GODP ${name}\n`).join("")}`;

const couple = (type: string) =>
  `${KARL}0 @I2@ INDI\n1 NAME Anna /Lang/\n1 SEX F\n1 BIRT\n2 DATE 1851\n0 @F1@ FAM\n1 HUSB @I1@\n1 WIFE @I2@\n${type}`;

const REGISTER = "0 @S1@ SOUR\n1 TITL Kirchenbuch\n";
const cited = (text: string, page = "2 PAGE 5\n") =>
  `1 SOUR @S1@\n${page}${text ? `2 DATA\n3 TEXT ${text}\n` : ""}`;

const idOf = (snapshot: TreeSnapshot, name: string): string =>
  [...snapshot.persons.keys()].find(
    (id) => displayName(snapshot, id) === name
  ) ?? "";

const eventsOf = (
  snapshot: TreeSnapshot,
  type: LifeEvent["type"],
  name = "Karl Kern"
): LifeEvent[] =>
  eventsOfPerson(snapshot, idOf(snapshot, name)).flatMap(({ event }) =>
    event.type === type ? [event] : []
  );

const godparents = (snapshot: TreeSnapshot) =>
  [...snapshot.participantsByEvent.values()]
    .flat()
    .filter(({ role }) => role === "godparent")
    .map(({ personPhrase }) => personPhrase);

describe("details of the file on what is here already (D-106)", () => {
  test("a tree's own file adds nothing and changes nothing", async () => {
    const store = await openStore();
    await createDemoTree(store);
    const { plan } = await merge(
      store,
      exportGedcom(await store.snapshot(), { version: "7.0" }).bytes
    );
    expect(Object.values(plan.rows).flat()).toEqual([]);
    expect(plan.fillings).toEqual([]);
    for (const patches of [
      plan.childPatches,
      plan.eventPatches,
      plan.familyPatches,
      plan.namePatches,
      plan.personPatches,
    ]) {
      expect([...patches]).toEqual([]);
    }
  });

  test("all godparents known by name only come in", async () => {
    const both = baptism("Fritz Huber", "Emma Lang");
    const stranger = await treeWith("0 @I9@ INDI\n1 NAME Anna /Huber/\n");
    const known = await treeWith(baptism("Fritz Huber"));
    for (const store of [stranger, known]) {
      // oxlint-disable-next-line no-await-in-loop -- two trees, one after the other
      const { after } = await merge(store, fileWith(both));
      expect(godparents(after)).toEqual(["Fritz Huber", "Emma Lang"]);
    }
  });

  test("a death takes in the cause, one that differs stays beside it", async () => {
    const died = (cause: string) =>
      fileWith(`${KARL}1 DEAT\n2 DATE 1900\n${cause}`);
    const store = await treeWith(`${KARL}1 DEAT\n2 DATE 1900\n`);
    const filled = await merge(store, died("2 CAUS Fieber\n2 AGNC Amt\n"));
    expect(eventsOf(filled.after, "death")).toMatchObject([
      { agency: "Amt", cause: "Fieber" },
    ]);
    const karl = idOf(filled.after, "Karl Kern");
    expect(filled.gains.get(karl)?.isPatched).toBe(true);
    const beside = await merge(store, died("2 CAUS Schlagfluss\n"));
    expect(eventsOf(beside.after, "death").map(({ cause }) => cause)).toEqual([
      "Fieber",
      "Schlagfluss",
    ]);
    await store.undo();
    await store.undo();
    expect(eventsOf(await store.snapshot(), "death")).toMatchObject([
      { agency: null, cause: null },
    ]);
  });

  test("a union nobody gave a type gets the one of the file", async () => {
    const store = await treeWith(couple(""));
    const { after } = await merge(
      store,
      fileWith(couple("1 _STAT Unmarried\n"))
    );
    expect([...after.families.values()].map(({ type }) => type)).toEqual([
      "unmarried",
    ]);
  });
});

describe("citations of the file (D-106)", () => {
  test("one source cited twice without a page stays cited twice", async () => {
    const store = await openStore();
    await store.write((tx) => {
      const sourceId = addSource(tx, { title: "Kirchenbuch" });
      for (const given of ["Karl", "Anna"]) {
        const id = addPerson(tx, { name: { given, surname: "Kern" } });
        addCitation(tx, { sourceId, targets: [{ id, kind: "person" }] });
      }
    });
    const { bytes } = exportGedcom(await store.snapshot(), { version: "7.0" });
    const { after, plan } = await merge(store, bytes);
    expect(plan.rows.citationLinks).toEqual([]);
    expect(after.citations.size).toBe(2);
  });

  test("a citation takes in its transcription, another reading stays beside it", async () => {
    const store = await treeWith(KARL + cited("") + REGISTER);
    const textsAfter = async (text: string) => {
      const { after } = await merge(
        store,
        fileWith(KARL + cited(text) + REGISTER)
      );
      return citationsFor(after, "person", idOf(after, "Karl Kern")).map(
        ({ transcription }) => transcription
      );
    };
    expect(await textsAfter("Karl, Sohn")).toEqual(["Karl, Sohn"]);
    expect(await textsAfter("Carl, Sohn")).toEqual([
      "Karl, Sohn",
      "Carl, Sohn",
    ]);
  });

  test("what a citation says of one person is not said of another", async () => {
    const anna = "0 @I2@ INDI\n1 NAME Anna /Lang/\n1 SEX F\n";
    const store = await treeWith(KARL + cited("Karl, Sohn", "") + REGISTER);
    const { after } = await merge(
      store,
      fileWith(anna + cited("", "") + REGISTER)
    );
    expect(
      citationsFor(after, "person", idOf(after, "Anna Lang")).map(
        ({ transcription }) => transcription
      )
    ).toEqual([null]);
  });
});

describe("a copy that comes back (D-115)", () => {
  test("two records of a person merged in the copy are one here too", async () => {
    const here = await openStore();
    await here.write((tx) => {
      for (const value of ["Bauer", "Müller"]) {
        const karl = addPerson(tx, {
          name: { given: "Karl", surname: "Kern" },
        });
        addEvent(tx, { principalId: karl, type: "occupation", value });
      }
    });
    const { back, copy } = await copyOf(here);
    const theirs = await copy.snapshot();
    const [keepId = "", otherId = ""] = theirs.persons.keys();
    await copy.write((tx) => {
      mergePersons(tx, theirs, keepId, otherId, new ChildTies());
    });
    const { after } = await merge(here, await back());
    expect(after.persons.size).toBe(1);
    expect(
      eventsOf(after, "occupation")
        .map(({ value }) => value ?? "")
        .toSorted((a, b) => a.localeCompare(b))
    ).toEqual(["Bauer", "Müller"]);
  });

  test("a cause changed there is taken, a transcription changed here stays", async () => {
    const here = await openStore();
    await here.write((tx) => {
      const sourceId = addSource(tx, { title: "Kirchenbuch" });
      for (const given of ["Karl", "Anna"]) {
        const id = addPerson(tx, { name: { given, surname: "Kern" } });
        addEvent(tx, { cause: "Fieber", principalId: id, type: "death" });
        addCitation(tx, {
          sourceId,
          targets: [{ id, kind: "person" }],
          transcription: given,
        });
      }
    });
    const { back, copy } = await copyOf(here);
    const [there] = eventsOf(await copy.snapshot(), "death");
    await copy.write((tx) => {
      updateEvent(tx, there?.id ?? "", { cause: "Typhus" });
    });
    const ours = await here.snapshot();
    const [reading] = citationsFor(ours, "person", idOf(ours, "Anna Kern"));
    await here.write((tx) => {
      tx.update(citations, reading?.id ?? "", { transcription: "Anna, led." });
    });
    const { after } = await merge(here, await back());
    expect(eventsOf(after, "death").map(({ cause }) => cause)).toEqual([
      "Typhus",
    ]);
    expect(
      citationsFor(after, "person", idOf(after, "Anna Kern")).map(
        ({ transcription }) => transcription
      )
    ).toEqual(["Anna, led."]);
  });

  test("that someone no longer lives is taken without a death", async () => {
    const here = await openStore();
    await here.write((tx) => {
      const id = addPerson(tx, { name: { given: "Karl", surname: "Kern" } });
      tx.update(persons, id, { isLiving: true });
    });
    const { back, copy } = await copyOf(here);
    const theirs = await copy.snapshot();
    const [there = ""] = theirs.persons.keys();
    await copy.write((tx) => {
      tx.update(persons, there, { isLiving: false });
    });
    const { after } = await merge(here, await back());
    expect([...after.persons.values()].map(({ isLiving }) => isLiving)).toEqual(
      [false]
    );
  });

  test("a partner replaced in the file is replaced here", async () => {
    const here = await openStore();
    await here.write((tx) => {
      const [anna, karl] = (["Anna", "Karl"] as const).map((given) =>
        addPerson(tx, {
          name: { given, surname: "Kern" },
          sex: given === "Anna" ? "F" : "M",
        })
      );
      addFamily(tx, { partner1Id: karl, partner2Id: anna });
    });
    const { back, copy } = await copyOf(here);
    const theirs = await copy.snapshot();
    const [familyId = ""] = theirs.families.keys();
    const wrong = theirs.partnersByFamily
      .get(familyId)
      ?.find(({ personId }) => personId === idOf(theirs, "Karl Kern"));
    await copy.write((tx) => {
      tx.remove(familyPartners, wrong?.id ?? "");
      const otto = addPerson(tx, {
        name: { given: "Otto", surname: "Kern" },
        sex: "M",
      });
      addPartner(tx, familyId, otto, wrong?.slot === 2 ? 2 : 1);
    });
    const { after } = await merge(here, await back());
    const [partners] = after.partnersByFamily.values();
    expect(
      partners?.map(({ personId }) => displayName(after, personId)).toSorted()
    ).toEqual(["Anna Kern", "Otto Kern"]);
    expect(after.persons.size).toBe(3);
  });
});
