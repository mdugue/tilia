import { expect, test } from "bun:test";

import { parseDate } from "../../dates";
import { gregorianSystem } from "../../dates/calendar-civil";
import { addChild, addEvent, addFamily, addPerson } from "../../store/commands";
import { openTreeStore } from "../../store/store";
import type { Tx } from "../../store/tx";
import { createBunSqliteTestAdapter } from "../../testing";
import { upcomingAnniversaries } from "../anniversaries";
import { treeFigures } from "../figures";

const born = (tx: Tx, personId: string, date: string) =>
  addEvent(tx, { date: parseDate(date), principalId: personId, type: "birth" });

const died = (tx: Tx, personId: string, date: string) =>
  addEvent(tx, { date: parseDate(date), principalId: personId, type: "death" });

/**
 * Two cousins marry: their child has the common grandparents twice in
 * the table of ancestors.
 */
const cousins = async () => {
  const store = await openTreeStore(createBunSqliteTestAdapter());
  const ids = await store.write((tx) => {
    const grandfather = addPerson(tx, { name: { given: "G" }, sex: "M" });
    const grandmother = addPerson(tx, { name: { given: "H" }, sex: "F" });
    const son = addPerson(tx, { name: { given: "S" }, sex: "M" });
    const daughter = addPerson(tx, { name: { given: "D" }, sex: "F" });
    const sonsWife = addPerson(tx, { name: { given: "W" }, sex: "F" });
    const daughtersHusband = addPerson(tx, { name: { given: "M" }, sex: "M" });
    const cousinA = addPerson(tx, { name: { given: "A" }, sex: "M" });
    const cousinB = addPerson(tx, { name: { given: "B" }, sex: "F" });
    const child = addPerson(tx, { name: { given: "C" }, sex: "F" });
    const top = addFamily(tx, {
      partner1Id: grandfather,
      partner2Id: grandmother,
    });
    addChild(tx, top, son);
    addChild(tx, top, daughter);
    const left = addFamily(tx, { partner1Id: son, partner2Id: sonsWife });
    addChild(tx, left, cousinA);
    const right = addFamily(tx, {
      partner1Id: daughtersHusband,
      partner2Id: daughter,
    });
    addChild(tx, right, cousinB);
    const couple = addFamily(tx, { partner1Id: cousinA, partner2Id: cousinB });
    addChild(tx, couple, child);
    born(tx, grandfather, "3 MAR 1801");
    died(tx, grandfather, "1890");
    born(tx, grandmother, "1805");
    died(tx, grandmother, "1850");
    born(tx, son, "1830");
    died(tx, son, "1900");
    born(tx, child, "1890");
    return { child, grandfather, grandmother, top };
  });
  return { ids, snapshot: await store.snapshot() };
};

test("ancestors who stand in the tree twice are found", async () => {
  const { ids, snapshot } = await cousins();
  const figures = treeFigures(snapshot, ids.child);
  expect(figures.generations).toBe(4);
  expect(figures.implex?.times).toBe(2);
  expect(figures.implex?.personIds.toSorted()).toEqual(
    [ids.grandfather, ids.grandmother].toSorted()
  );
  // Parents and grandparents are whole; of the eight great-grandparents
  // the same two stand in four places.
  expect(figures.ancestors).toMatchObject({
    generation: 3,
    known: 4,
    possible: 8,
  });
  expect(figures.ancestors?.personIds.toSorted()).toEqual(
    [ids.grandfather, ids.grandmother].toSorted()
  );
});

test("lives are measured only where birth and death are known", async () => {
  const { ids, snapshot } = await cousins();
  const figures = treeFigures(snapshot, ids.child);
  expect(figures.longestLife).toEqual({ personId: ids.grandfather, years: 89 });
  expect(figures.averageLife).toEqual({ lives: 3, years: 68 });
  expect(figures.earliest).toEqual({ personId: ids.grandfather, year: 1801 });
});

test("a family counts as large from four children on", async () => {
  const { ids, snapshot } = await cousins();
  expect(treeFigures(snapshot, ids.child).largestFamily).toBeNull();

  const store = await openTreeStore(createBunSqliteTestAdapter());
  const familyId = await store.write((tx) => {
    const mother = addPerson(tx, { name: { given: "M" } });
    const family = addFamily(tx, { partner1Id: mother });
    for (const given of ["A", "B", "C", "D", "E"]) {
      addChild(tx, family, addPerson(tx, { name: { given } }));
    }
    return family;
  });
  const largest = treeFigures(await store.snapshot(), null).largestFamily;
  expect(largest?.children).toBe(5);
  expect(largest?.familyId).toBe(familyId);
  expect(largest?.partnerIds).toHaveLength(1);
});

test("without a home person only the figures of all lives remain", async () => {
  const { snapshot } = await cousins();
  const figures = treeFigures(snapshot, null);
  expect(figures.generations).toBe(0);
  expect(figures.ancestors).toBeNull();
  expect(figures.implex).toBeNull();
  expect(figures.longestLife).not.toBeNull();
});

test("anniversaries come soonest first, only for days known exactly", async () => {
  const store = await openTreeStore(createBunSqliteTestAdapter());
  const ids = await store.write((tx) => {
    const old = addPerson(tx, { name: { given: "O" } });
    const young = addPerson(tx, { isLiving: true, name: { given: "Y" } });
    const vague = addPerson(tx, { name: { given: "V" } });
    const wife = addPerson(tx, { name: { given: "W" } });
    born(tx, old, "12 DEC 1776");
    died(tx, old, "20 DEC 1850");
    born(tx, young, "10 DEC 1965");
    born(tx, vague, "ABT 11 DEC 1900");
    const family = addFamily(tx, { partner1Id: old, partner2Id: wife });
    addEvent(tx, {
      date: parseDate("2 JAN 1800"),
      familyId: family,
      type: "marriage",
    });
    return { old, wife, young };
  });
  const today = gregorianSystem.toJdn(2026, 12, 9);
  const found = upcomingAnniversaries(await store.snapshot(), 30, today);
  expect(
    found.map(({ inDays, kind, living, personIds, years }) => ({
      inDays,
      kind,
      living,
      personIds,
      years,
    }))
  ).toEqual([
    {
      inDays: 1,
      kind: "birth",
      living: true,
      personIds: [ids.young],
      years: 61,
    },
    {
      inDays: 3,
      kind: "birth",
      living: false,
      personIds: [ids.old],
      years: 250,
    },
    {
      inDays: 11,
      kind: "death",
      living: false,
      personIds: [ids.old],
      years: 176,
    },
    {
      inDays: 24,
      kind: "marriage",
      living: false,
      personIds: [ids.old, ids.wife],
      years: 227,
    },
  ]);
  expect(upcomingAnniversaries(await store.snapshot(), 2, today)).toHaveLength(
    1
  );
});
