import { describe, expect, test } from "bun:test";

import { toJdn } from "../../dates";
import { momentOfJdn } from "../context";

const jdnOf = (year: number, month: number, day: number): number =>
  toJdn({ calendar: "GREGORIAN", day, month, year }).min;

describe("a day as a moment in years", () => {
  test("the first and the last day of a year lie in that year", () => {
    for (let year = 1500; year <= 2100; year += 1) {
      expect(momentOfJdn(jdnOf(year, 1, 1))).toBe(year);
      expect(Math.floor(momentOfJdn(jdnOf(year, 12, 31)))).toBe(year);
    }
  });

  test("the middle of a year is half of it", () => {
    expect(momentOfJdn(jdnOf(1848, 7, 1))).toBeCloseTo(1848.5, 2);
  });
});
