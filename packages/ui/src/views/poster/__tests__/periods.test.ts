import { expect, test } from "bun:test";

import { centuryOf, stepOf } from "../periods";

const years = (...list: number[]) =>
  list.map((year) => ({ from: year, to: year }));

test("a century runs as people count it, 1800 to 1899 the 19th", () => {
  expect(centuryOf(1800)).toBe(19);
  expect(centuryOf(1899)).toBe(19);
  expect(centuryOf(1900)).toBe(20);
});

test("by itself, the period is the longest that still gives five colours", () => {
  // Five centuries: they are enough.
  expect(stepOf(years(1620, 1750, 2012), "auto")).toBe(100);
  // A family of two centuries goes by quarter centuries.
  expect(stepOf(years(1880, 1950, 2005), "auto")).toBe(25);
  // Born within forty years: by decades.
  expect(stepOf(years(1950, 1990), "auto")).toBe(10);
  expect(stepOf([], "auto")).toBe(100);
});

test("a period chosen by hand is kept, whatever the span", () => {
  expect(stepOf(years(1620, 2012), "10")).toBe(10);
  expect(stepOf(years(1950, 1990), "100")).toBe(100);
});

test("births known only to the century keep the family in centuries", () => {
  const exact = years(1880, 1910, 1935, 1960, 1985, 2005);
  const centuries = [1600, 1700, 1700, 1800, 1800, 1800].map((from) => ({
    from,
    to: from + 99,
  }));
  expect(stepOf(exact, "auto")).toBe(25);
  expect(stepOf([...exact, ...centuries], "auto")).toBe(100);
});
