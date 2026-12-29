import { expect, test } from "bun:test";

import { parseDate } from "../../dates";
import { gregorianSystem } from "../../dates/calendar-civil";
import {
  lastRecordedYearOf,
  outdatedRecordYearOf,
} from "../../snapshot/living";
import {
  addChild,
  addCitation,
  addEvent,
  addFamily,
  addPerson,
  addSource,
} from "../../store/commands";
import { openTreeStore } from "../../store/store";
import type { Tx } from "../../store/tx";
import { createBunSqliteTestAdapter } from "../../testing";
import { chooseUpcoming, upcomingAnniversaries } from "../anniversaries";
import type { Anniversary } from "../anniversaries";
import { familyBand } from "../band";
import { treeFigures } from "../figures";
import { birthYears } from "../life";
import { pickAgain, pickOfDay } from "../pick";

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
});

test("lives are measured only where birth and death are known", async () => {
  const { ids, snapshot } = await cousins();
  const figures = treeFigures(snapshot, ids.child);
  expect(figures.longestLife).toEqual({
    personId: ids.grandfather,
    span: [1801, 1890],
    years: 89,
  });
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
    // Who was only taken in is no child of the family.
    addChild(tx, family, addPerson(tx, { name: { given: "F" } }), {
      relationToPartner1: "foster",
      relationToPartner2: "foster",
    });
    return family;
  });
  const largest = treeFigures(await store.snapshot(), null).largestFamily;
  expect(largest?.children).toBe(5);
  expect(largest?.familyId).toBe(familyId);
  expect(largest?.partnerIds).toHaveLength(1);
  expect(largest?.childIds).toHaveLength(5);
});

test("only the known years of birth are found", async () => {
  const { snapshot } = await cousins();
  // Of nine persons four have a year of birth; the others are left out.
  expect(
    birthYears(snapshot, snapshot.persons.keys()).toSorted(
      (left, right) => left - right
    )
  ).toEqual([1801, 1805, 1830, 1890]);
});

test("without a home person only the figures of all lives remain", async () => {
  const { snapshot } = await cousins();
  const figures = treeFigures(snapshot, null);
  // The tree itself still spans grandparents, parents, cousins and child.
  expect(figures.generations).toBe(4);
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

test("a birth with two dates has one birthday, the preferred one", async () => {
  const store = await openTreeStore(createBunSqliteTestAdapter());
  await store.write((tx) => {
    const person = addPerson(tx, { isLiving: true, name: { given: "A" } });
    born(tx, person, "14 DEC 1965");
    addEvent(tx, {
      date: parseDate("12 DEC 1965"),
      isPrimary: true,
      principalId: person,
      type: "birth",
    });
  });
  const today = gregorianSystem.toJdn(2026, 12, 9);
  const found = upcomingAnniversaries(await store.snapshot(), 30, today);
  expect(found.map(({ day }) => day)).toEqual([12]);
});

test("ages are completed years, not the difference of two years", async () => {
  const store = await openTreeStore(createBunSqliteTestAdapter());
  await store.write((tx) => {
    const gone = addPerson(tx, { name: { given: "Gone" } });
    born(tx, gone, "31 DEC 1800");
    died(tx, gone, "1 JAN 1890");
    const old = addPerson(tx, { isLiving: true, name: { given: "Old" } });
    born(tx, old, "24 DEC 1933");
  });
  const today = gregorianSystem.toJdn(2026, 12, 10);
  const figures = treeFigures(await store.snapshot(), null, "de", today);
  expect(figures.longestLife?.years).toBe(89);
  expect(figures.oldestLiving?.years).toBe(92);
});

test("an open date gives no age to the figures", async () => {
  const store = await openTreeStore(createBunSqliteTestAdapter());
  await store.write((tx) => {
    const known = addPerson(tx, { name: { given: "Known" } });
    born(tx, known, "1912");
    died(tx, known, "1980");
    const after = addPerson(tx, { name: { given: "After" } });
    born(tx, after, "1822");
    died(tx, after, "AFT 1900");
    const before = addPerson(tx, { name: { given: "Before" } });
    born(tx, before, "BEF 1700");
    died(tx, before, "1790");
  });
  const figures = treeFigures(await store.snapshot(), null, "de");
  expect(figures.longestLife?.years).toBe(68);
});

test("the living are counted with the oldest and the youngest", async () => {
  const store = await openTreeStore(createBunSqliteTestAdapter());
  const ids = await store.write((tx) => {
    const old = addPerson(tx, { isLiving: true, name: { given: "Old" } });
    const young = addPerson(tx, { isLiving: true, name: { given: "Young" } });
    const gone = addPerson(tx, { name: { given: "Gone" } });
    born(tx, old, "1930");
    born(tx, young, "2020");
    born(tx, gone, "1700");
    return { old, young };
  });
  const today = gregorianSystem.toJdn(2026, 12, 10);
  const figures = treeFigures(await store.snapshot(), null, "de", today);
  expect(figures.oldestLiving).toEqual({
    personId: ids.old,
    span: [1930, 2026],
    years: 96,
  });
  expect(figures.youngestLiving?.personId).toBe(ids.young);
  expect(figures.youngestLiving?.years).toBe(6);
});

test("a living person last recorded years ago carries that year", async () => {
  const store = await openTreeStore(createBunSqliteTestAdapter());
  const old = await store.write((tx) => {
    const person = addPerson(tx, { name: { given: "Old" } });
    const birth = born(tx, person, "1924");
    const book = addSource(tx, { title: "Family book" });
    addCitation(tx, {
      date: parseDate("2012"),
      sourceId: book,
      targets: [{ id: birth, kind: "event" }],
    });
    return person;
  });
  const today = gregorianSystem.toJdn(2026, 12, 10);
  const snapshot = await store.snapshot();
  expect(lastRecordedYearOf(snapshot, old)).toBe(2012);
  expect(treeFigures(snapshot, null, "de", today).oldestLiving).toEqual({
    personId: old,
    recordedYear: 2012,
    span: [1924, 2026],
    years: 102,
  });
});

test("only an old record after the birth gives a stand year", async () => {
  const store = await openTreeStore(createBunSqliteTestAdapter());
  const ids = await store.write((tx) => {
    const book = addSource(tx, { title: "Book" });
    const cite = (target: string, date: string) =>
      addCitation(tx, {
        date: parseDate(date),
        sourceId: book,
        targets: [{ id: target, kind: "event" }],
      });
    const open = addPerson(tx, { name: { given: "Open" } });
    cite(born(tx, open, "1950"), "AFT 1990");
    const certificate = addPerson(tx, { name: { given: "Certificate" } });
    cite(born(tx, certificate, "1950"), "1950");
    const recent = addPerson(tx, { name: { given: "Recent" } });
    cite(born(tx, recent, "1950"), "2020");
    return { certificate, open, recent };
  });
  const today = gregorianSystem.toJdn(2026, 12, 10);
  const snapshot = await store.snapshot();
  expect(outdatedRecordYearOf(snapshot, ids.open, today)).toBe(1990);
  expect(outdatedRecordYearOf(snapshot, ids.certificate, today)).toBeNull();
  expect(outdatedRecordYearOf(snapshot, ids.recent, today)).toBeNull();
});

test("names are counted by their first given name and their surname", async () => {
  const store = await openTreeStore(createBunSqliteTestAdapter());
  await store.write((tx) => {
    addPerson(tx, { name: { given: "Johann Georg", surname: "Lindner" } });
    addPerson(tx, { name: { given: "Johann", surname: "Lindner" } });
    addPerson(tx, { name: { given: "Anna", surname: "Vogel" } });
  });
  const figures = treeFigures(await store.snapshot(), null);
  expect(figures.surnames.count).toBe(2);
  expect(
    figures.surnames.top.map(({ name, personIds }) => [name, personIds.length])
  ).toEqual([
    ["Lindner", 2],
    ["Vogel", 1],
  ]);
  expect(figures.givenNames[0]?.name).toBe("Johann");
  expect(figures.givenNames[0]?.personIds).toHaveLength(2);
});

/**
 * Two lines: Lindner begins with August, Vogel with Ernst. Their
 * grandchild Paul descends from both, carries the name Lindner and so
 * counts there, once.
 */
const twoLines = async () => {
  const store = await openTreeStore(createBunSqliteTestAdapter());
  const ids = await store.write((tx) => {
    const august = addPerson(tx, {
      lineage: "Lindner",
      name: { given: "August", surname: "Lindner" },
    });
    const ernst = addPerson(tx, {
      lineage: "Vogel",
      name: { given: "Ernst", surname: "Vogel" },
    });
    const son = addPerson(tx, { name: { given: "Karl", surname: "Lindner" } });
    const daughter = addPerson(tx, {
      name: { given: "Rosa", surname: "Vogel" },
    });
    const grandchild = addPerson(tx, {
      name: { given: "Paul", surname: "Lindner" },
    });
    const stranger = addPerson(tx, { name: { given: "Ida", surname: "Kühn" } });
    const wife = addPerson(tx, { name: { given: "Marie", surname: "Kühn" } });
    addFamily(tx, { partner1Id: grandchild, partner2Id: wife });
    born(tx, wife, "1865");
    addChild(tx, addFamily(tx, { partner1Id: august }), son);
    addChild(tx, addFamily(tx, { partner1Id: ernst }), daughter);
    addChild(
      tx,
      addFamily(tx, { partner1Id: son, partner2Id: daughter }),
      grandchild
    );
    born(tx, august, "1800");
    died(tx, august, "1860");
    born(tx, ernst, "1805");
    died(tx, ernst, "1850");
    born(tx, son, "1830");
    died(tx, son, "1890");
    born(tx, daughter, "1835");
    died(tx, daughter, "1880");
    born(tx, grandchild, "1860");
    died(tx, grandchild, "1920");
    born(tx, stranger, "1900");
    died(tx, stranger, "1950");
    return { august, ernst };
  });
  return { ids, snapshot: await store.snapshot() };
};

test("the band counts each person once, in a line before a surname", async () => {
  const { ids, snapshot } = await twoLines();
  const band = familyBand(snapshot, gregorianSystem.toJdn(2026, 12, 10));
  expect(band?.from).toBe(1800);
  expect(band?.to).toBe(2020);
  const groups = band?.groups ?? [];
  expect(groups.map((group) => [group.key, group.persons])).toEqual([
    // August, Karl, Paul and Marie, who married into the line.
    [`line:${ids.august}`, 4],
    [`line:${ids.ernst}`, 2],
    ["other", 1],
  ]);
  expect(groups[0]?.label).toBe("Lindner");
  // Rosa carries her father's name and stays in his line; in the 1840s
  // the Lindner line was August and Karl.
  expect(groups[0]?.counts[4]).toBe(2);
  const all = groups.reduce((sum, group) => sum + group.persons, 0);
  expect(all).toBe(snapshot.persons.size);
});

test("a tree without lines is banded by surname", async () => {
  const { snapshot } = await cousins();
  const band = familyBand(snapshot, gregorianSystem.toJdn(2026, 12, 10));
  // Nobody has a surname here, and four have no year of birth.
  expect(band?.groups.map((group) => group.kind)).toEqual(["other"]);
  expect(band?.undated).toBe(5);
  expect(
    familyBand(
      await (async () => {
        const store = await openTreeStore(createBunSqliteTestAdapter());
        return await store.snapshot();
      })()
    )
  ).toBeNull();
});

const CANDIDATES = ["a", "b", "c", "d", "e", "f", "g"].map((key, index) => ({
  key,
  weight: index + 1,
}));

test("the figures of a day are the same all day and differ from yesterday", () => {
  const options = { count: 4, seed: "project-1" };
  const today = pickOfDay(CANDIDATES, { ...options, day: 2_461_385 });
  expect(today).toHaveLength(4);
  expect(new Set(today).size).toBe(4);
  expect(pickOfDay(CANDIDATES, { ...options, day: 2_461_385 })).toEqual(today);
  const tomorrow = pickOfDay(CANDIDATES, { ...options, day: 2_461_386 });
  expect(tomorrow.toSorted()).not.toEqual(today.toSorted());
  expect(
    pickOfDay(CANDIDATES, { ...options, day: 2_461_385, first: ["a", "x"] })[0]
  ).toBe("a");
});

test("shuffling shows other figures first and the same ones for the same turn", () => {
  const shown = ["a", "b", "c", "d"];
  const options = { count: 4, seed: "project-1", shown };
  const again = pickAgain(CANDIDATES, { ...options, turn: 1 });
  expect(again).toHaveLength(4);
  expect(new Set(again).size).toBe(4);
  expect(again.filter((key) => shown.includes(key))).toHaveLength(1);
  expect(pickAgain(CANDIDATES, { ...options, turn: 1 })).toEqual(again);
});

const anniversary = (
  years: number,
  inDays: number,
  living = false
): Anniversary => ({
  day: 1,
  eventId: `${years}-${inDays}`,
  inDays,
  kind: "birth",
  living,
  month: 1,
  personIds: [],
  years,
});

test("upcoming dates put the living and round years first", () => {
  const list = [
    anniversary(173, 0),
    anniversary(200, 5),
    anniversary(40, 9, true),
    anniversary(81, 1),
    anniversary(66, 2),
  ];
  const { more, shown } = chooseUpcoming(list, 3);
  expect(shown.map((entry) => entry.eventId)).toEqual(
    ["200-5", "40-9", "173-0"].toSorted(
      (left, right) => Number(left.split("-")[1]) - Number(right.split("-")[1])
    )
  );
  expect(more).toBe(2);
});

test("a person dated only by the century is spread over it in the band", async () => {
  const store = await openTreeStore(createBunSqliteTestAdapter());
  await store.write((tx) => {
    const person = addPerson(tx, { name: { given: "Ahn" }, sex: "M" });
    born(tx, person, "zwischen 1800 und 1899");
    died(tx, person, "zwischen 1900 und 1999");
  });
  const snapshot = await store.snapshot();
  const band = familyBand(snapshot, gregorianSystem.toJdn(2026, 12, 10));
  const counts = band?.groups[0]?.counts ?? [];
  expect(band?.from).toBe(1800);
  // Born by the end of the 1800s in a tenth of the cases, of the 1850s in
  // six tenths; certainly alive in 1900, gone by 2000.
  expect(counts[0]).toBeCloseTo(0.1);
  expect(counts[5]).toBeCloseTo(0.6);
  expect(counts[10]).toBeCloseTo(1);
  expect(counts[15]).toBeCloseTo(0.5);
  expect(counts[20] ?? 0).toBe(0);
  // It never names a year: no figure takes 1849 as the person's birth.
  expect(birthYears(snapshot, snapshot.persons.keys())).toEqual([]);
});
