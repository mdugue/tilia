import { expect, test } from "bun:test";

import { centuryOf, stepOf } from "../periods";

test("a century takes 1900 into the 19th and 1901 into the 20th", () => {
  expect(centuryOf(1900)).toBe(19);
  expect(centuryOf(1901)).toBe(20);
});

test("by itself, the period is the longest that still gives five colours", () => {
  // Five centuries: they are enough.
  expect(stepOf([1620, 1750, 2012], "auto")).toBe(100);
  // A family of two centuries goes by quarter centuries.
  expect(stepOf([1880, 1950, 2005], "auto")).toBe(25);
  // Born within forty years: by decades.
  expect(stepOf([1950, 1990], "auto")).toBe(10);
  expect(stepOf([], "auto")).toBe(100);
});

test("a period chosen by hand is kept, whatever the span", () => {
  expect(stepOf([1620, 2012], "10")).toBe(10);
  expect(stepOf([1950, 1990], "100")).toBe(100);
});
