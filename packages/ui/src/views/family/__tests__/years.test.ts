import { describe, expect, test } from "bun:test";

import { addEvent, addPerson, fromCanonical, openTreeStore } from "@urahn/core";
import { createBunSqliteTestAdapter } from "@urahn/core/testing";

import { livedIn, livingAt, livingCurve, spanOf, yearsOf } from "../years";

const NOW = 2026.5;

/** The years of somebody with these events, each a type and a date. */
const yearsWith = async (
  events: readonly (readonly ["birth" | "death" | "occupation", string])[]
) => {
  const store = await openTreeStore(createBunSqliteTestAdapter());
  const id = await store.write((tx) => {
    const personId = addPerson(tx, { name: { given: "Ida" } });
    for (const [type, date] of events) {
      addEvent(tx, { date: fromCanonical(date), principalId: personId, type });
    }
    return personId;
  });
  return yearsOf(await store.snapshot(), id, NOW);
};

describe("from when to when somebody lived", () => {
  test("birth and death, both known", async () => {
    const years = await yearsWith([
      ["birth", "3 MAR 1820"],
      ["death", "1 JUL 1890"],
    ]);
    expect(years).toMatchObject({ born: true, ends: true });
    expect(livedIn(years ?? undefined, 1820)).toBe(true);
    expect(livedIn(years ?? undefined, 1890)).toBe(true);
    expect(livedIn(years ?? undefined, 1891)).toBe(false);
  });

  test("no end is made up where none is recorded", async () => {
    const years = await yearsWith([
      ["birth", "1700"],
      ["occupation", "1731"],
    ]);
    expect(years?.ends).toBe(false);
    expect(Math.floor(years?.to ?? 0)).toBe(1731);
  });

  test("died after a year: alive until then, and it is no end", async () => {
    const years = await yearsWith([
      ["birth", "1700"],
      ["death", "AFT 1760"],
    ]);
    expect(years?.ends).toBe(false);
    expect(Math.floor(years?.to ?? 0)).toBeGreaterThanOrEqual(1760);
  });

  test("somebody without a date has no years", async () => {
    expect(await yearsWith([])).toBeNull();
    expect(livedIn(undefined, 1900)).toBe(false);
  });
});

describe("the years of many", () => {
  const LIVES = [
    { from: 1800.4, to: 1860.2 },
    { from: 1830, to: 1870.9 },
  ];

  test("the span is in whole years", () => {
    expect(spanOf(LIVES)).toEqual({ from: 1800, to: 1870 });
    expect(spanOf([])).toBeNull();
    // Known by one moment alone: there is still something to draw.
    expect(spanOf([{ from: 1850.5, to: 1850.5 }])).toEqual({
      from: 1850,
      to: 1851,
    });
  });

  test("a year counts whoever lived in it, however short", () => {
    expect(livingAt(LIVES, 1800)).toBe(1);
    expect(livingAt(LIVES, 1860)).toBe(2);
    expect(livingAt(LIVES, 1871)).toBe(0);
    expect(livingCurve(LIVES, { from: 1790, to: 1870 }, 4)).toEqual([
      0, 1, 2, 2, 1,
    ]);
  });
});
