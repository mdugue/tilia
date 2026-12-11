import { describe, expect, test } from "bun:test";

import { parseDate } from "../../dates";
import { exportGedcom } from "../../gedcom";
import { importGedcom } from "../../gedcom/import/index.ts";
import { displayName, eventsOfPerson } from "../../snapshot";
import type { TreeSnapshot } from "../../snapshot";
import {
  addChild,
  addEvent,
  addFamily,
  addName,
  addPerson,
  deleteEvent,
  deletePerson,
  updateEvent,
} from "../../store/commands";
import { openTreeStore } from "../../store/store";
import type { TreeStore } from "../../store/store";
import { createBunSqliteTestAdapter } from "../../testing";
import { baseFor, basesOf, fileStandOf, newStand } from "../base";
import { readIncoming } from "../incoming";
import { pairPersons } from "../match";
import { planMerge, writeMerge } from "../plan";
import { standForExport } from "../remember";
import { compareWithBase, recordKey } from "../three-way";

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
const sharedStand = async () => {
  const here = await family();
  const snapshot = await here.snapshot();
  const stand = await standForExport(here, snapshot, NOW);
  const { bytes } = exportGedcom(snapshot, { stand, version: "7.0" });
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
  const { stand } = newStand(theirs, NOW);
  const { bytes } = exportGedcom(theirs, { stand, version: "7.0" });
  const ours = await here.snapshot();
  const incoming = await readIncoming(null, bytes, { now: NOW });
  const base = baseFor(
    basesOf(ours.meta),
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

describe("merging with a shared base (D-107)", () => {
  test("a file Urahn writes in full names its stand, and its copy keeps it", async () => {
    const { copy, here } = await sharedStand();
    const hereNow = await here.snapshot();
    const copyNow = await copy.snapshot();
    const [ours] = basesOf(hereNow.meta);
    const [theirs] = basesOf(copyNow.meta);
    expect(ours?.stand).toBeString();
    expect(theirs?.stand).toBe(ours?.stand ?? "");
    expect(theirs?.records).toEqual(ours?.records ?? {});
  });

  test("keeping a stand leaves nothing to undo or to save", async () => {
    const here = await family();
    const before = await here.changesSince(0);
    const depth = await here.undoDepth();
    await standForExport(here, await here.snapshot(), NOW);
    const after = await here.changesSince(0);
    expect(await here.undoDepth()).toBe(depth);
    expect(after.count).toBe(before.count);
  });

  test("a file without living persons names no stand", async () => {
    const here = await family();
    const snapshot = await here.snapshot();
    const { stand } = newStand(snapshot, NOW);
    const { bytes } = exportGedcom(snapshot, {
      excludeLiving: true,
      stand,
      version: "7.0",
    });
    const incoming = await readIncoming(null, bytes, { now: NOW });
    expect(fileStandOf(incoming.reading.header)).toBeNull();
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

  test("a person changed on both sides keeps the values of both", async () => {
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
    // The base knows records, not their parts: the birth of the file comes
    // in again next to the one changed here, as without a base (D-106).
    expect(birthYears(after, "Anna Meier")).toEqual(["1852", "1853"]);
  });
});
