import { describe, expect, test } from "bun:test";

import { fromCanonical } from "../canonical";
import { toJdn } from "../jdn";
import {
  ageBetween,
  compareDates,
  dateToColumns,
  isWideDate,
  OPEN_BOUND_WINDOW_DAYS,
  sortRange,
  yearOf,
  yearSpanOf,
} from "../sort";
import type { HistoricalDate, JdnRange } from "../types";

const date = (canonical: string): HistoricalDate => fromCanonical(canonical);

const range = (canonical: string): JdnRange => {
  const result = sortRange(date(canonical));
  if (!result) {
    throw new Error(`no sort range for ${canonical}`);
  }
  return result;
};

const dayNumber = (year: number, month: number, day: number): number =>
  toJdn({ calendar: "GREGORIAN", day, month, year }).min;

describe("sortRange", () => {
  test("points cover their nominal range, whatever the qualifier", () => {
    expect(range("12 MAR 1743")).toEqual({
      max: dayNumber(1743, 3, 12),
      min: dayNumber(1743, 3, 12),
    });
    expect(range("MAR 1743")).toEqual({
      max: dayNumber(1743, 3, 31),
      min: dayNumber(1743, 3, 1),
    });
    expect(range("1743")).toEqual({
      max: dayNumber(1743, 12, 31),
      min: dayNumber(1743, 1, 1),
    });
    for (const qualifier of ["ABT", "EST", "CAL"]) {
      expect(range(`${qualifier} 1743`)).toEqual(range("1743"));
    }
  });

  test("before and after use a 25-year window next to the bound", () => {
    expect(OPEN_BOUND_WINDOW_DAYS).toBe(9131);
    expect(range("BEF 1810")).toEqual({
      max: dayNumber(1809, 12, 31),
      min: dayNumber(1810, 1, 1) - OPEN_BOUND_WINDOW_DAYS,
    });
    expect(range("AFT MAY 1820")).toEqual({
      max: dayNumber(1820, 5, 31) + OPEN_BOUND_WINDOW_DAYS,
      min: dayNumber(1820, 6, 1),
    });
  });

  test("ranges and periods", () => {
    const span = { max: dayNumber(1810, 12, 31), min: dayNumber(1800, 1, 1) };
    expect(range("BET 1800 AND 1810")).toEqual(span);
    expect(range("FROM 1800 TO 1810")).toEqual(span);
    expect(range("BET 1810 AND 1800")).toEqual(span);
    expect(range("FROM 1900")).toEqual({
      max: dayNumber(1900, 12, 31) + OPEN_BOUND_WINDOW_DAYS,
      min: dayNumber(1900, 1, 1),
    });
    expect(range("TO 1910")).toEqual({
      max: dayNumber(1910, 12, 31),
      min: dayNumber(1910, 1, 1) - OPEN_BOUND_WINDOW_DAYS,
    });
  });

  test("dates without a range", () => {
    expect(sortRange(date("(kurz nach Ostern)"))).toBeNull();
    expect(sortRange(date("FROM TO"))).toBeNull();
  });

  test("calendars are compared on the same day scale", () => {
    expect(range("JULIAN 5 OCT 1582")).toEqual(range("15 OCT 1582"));
    expect(range("FRENCH_R 18 BRUM 8")).toEqual(range("9 NOV 1799"));
    expect(range("HEBREW 15 NSN 5784")).toEqual(range("23 APR 2024"));
  });
});

describe("compareDates", () => {
  test("chronological order, undated last", () => {
    const sorted = [
      "(kurz nach Ostern)",
      "1810",
      "AFT 1810",
      "BEF 1810",
      "MAR 1810",
      "1 MAR 1810",
      "ABT 1700",
      "BET 1700 AND 1705",
      "44 BCE",
    ]
      .map(date)
      .toSorted(compareDates)
      .map((entry) => dateToColumns(entry).dateValue);
    expect(sorted).toEqual([
      "44 BCE",
      "ABT 1700",
      "BET 1700 AND 1705",
      "BEF 1810",
      "1810",
      "1 MAR 1810",
      "MAR 1810",
      "AFT 1810",
      "(kurz nach Ostern)",
    ]);
  });

  test("null, undefined and text are equal and last", () => {
    const text = date("(irgendwann)");
    expect(compareDates(null, undefined)).toBe(0);
    expect(compareDates(text, null)).toBe(0);
    expect(compareDates(null, date("1800"))).toBeGreaterThan(0);
    expect(compareDates(date("1800"), text)).toBeLessThan(0);
    expect(compareDates(date("1800"), date("1800"))).toBe(0);
    expect(compareDates(date("1800"), date("JAN 1800"))).toBeGreaterThan(0);
  });
});

describe("yearOf", () => {
  test.each([
    ["12 MAR 1743", 1743],
    ["1743", 1743],
    ["ABT 1743", 1743],
    ["BEF 1810", 1810],
    ["AFT 1810", 1810],
    ["BET 1800 AND 1810", 1805],
    ["FROM 1900 TO 1910", 1900],
    ["TO 1910", 1910],
    ["JULIAN 1700", 1700],
    ["JULIAN 25 DEC 1700", 1701],
    ["11 FEB 1731/32", 1732],
    ["FRENCH_R 18 BRUM 8", 1799],
    ["HEBREW 5600", 1840],
    ["44 BCE", -44],
    ["1 BCE", -1],
  ] as const)("%p -> %p", (canonical, year) => {
    expect(yearOf(date(canonical))).toBe(year);
  });

  test("no year without a date", () => {
    expect(yearOf(null)).toBeNull();
    expect(yearOf(undefined)).toBeNull();
    expect(yearOf(date("(irgendwann)"))).toBeNull();
    expect(yearOf(date("FROM TO"))).toBeNull();
  });
});

const age = (from: string, to: string): ReturnType<typeof ageBetween> =>
  ageBetween(date(from), date(to));

const exact = (years: number): ReturnType<typeof ageBetween> => ({
  approximate: false,
  maxYears: years,
  minYears: years,
  years,
});

describe("ageBetween", () => {
  test("a leap year does not cost a life between two years a year", () => {
    expect(age("1911", "2000")?.years).toBe(89);
    expect(age("1912", "2001")?.years).toBe(89);
    expect(age("1912", "2000")?.years).toBe(88);
  });

  test("birthday arithmetic for exact dates", () => {
    expect(age("12 MAR 1743", "11 MAR 1810")).toEqual(exact(66));
    expect(age("12 MAR 1743", "12 MAR 1810")).toEqual(exact(67));
    expect(age("12 MAR 1743", "13 MAR 1810")).toEqual(exact(67));
    expect(age("12 MAR 1743", "12 MAR 1743")).toEqual(exact(0));
    expect(age("29 FEB 1804", "28 FEB 1805")).toEqual(exact(0));
    expect(age("29 FEB 1804", "1 MAR 1805")).toEqual(exact(1));
    // The calendars are converted before comparing.
    expect(age("JULIAN 1 MAR 1700", "11 MAR 1750")).toEqual(exact(49));
    expect(age("JULIAN 1 MAR 1700", "12 MAR 1750")).toEqual(exact(50));
  });

  test("incomplete dates give a range", () => {
    expect(age("1743", "11 MAR 1810")).toEqual({
      approximate: true,
      maxYears: 67,
      minYears: 66,
      years: 66,
    });
    expect(age("1743", "1810")).toEqual({
      approximate: true,
      maxYears: 67,
      minYears: 66,
      years: 67,
    });
    expect(age("ABT 12 MAR 1743", "11 MAR 1810")).toEqual({
      approximate: true,
      maxYears: 66,
      minYears: 66,
      years: 66,
    });
    expect(age("BET 1740 AND 1745", "1 JUL 1800")).toEqual({
      approximate: true,
      maxYears: 60,
      minYears: 54,
      years: 57,
    });
  });

  test("open bounds use the sort window", () => {
    expect(age("BEF 1750", "1 JAN 1800")).toEqual({
      approximate: true,
      maxYears: 75,
      minYears: 50,
      years: 62,
    });
  });

  test("overlapping ranges cannot be negative", () => {
    expect(age("1743", "MAR 1743")).toEqual({
      approximate: true,
      maxYears: 0,
      minYears: 0,
      years: 0,
    });
  });

  test("no age without two ordered dates", () => {
    expect(age("1810", "1743")).toBeNull();
    expect(age("(irgendwann)", "1743")).toBeNull();
    expect(age("1743", "FROM TO")).toBeNull();
  });
});

describe("dateToColumns", () => {
  test("canonical value plus sort range", () => {
    expect(dateToColumns(date("ABT 12 MAR 1743"))).toEqual({
      dateSortMax: dayNumber(1743, 3, 12),
      dateSortMin: dayNumber(1743, 3, 12),
      dateValue: "ABT 12 MAR 1743",
    });
    expect(dateToColumns(date("(kurz nach Ostern)"))).toEqual({
      dateSortMax: null,
      dateSortMin: null,
      dateValue: "(kurz nach Ostern)",
    });
    expect(dateToColumns(null)).toEqual({
      dateSortMax: null,
      dateSortMin: null,
      dateValue: null,
    });
  });
});

describe("wide dates", () => {
  test("a date that leaves more than ten years open names no year", () => {
    expect(yearSpanOf(date("BET 1800 AND 1899"))).toEqual({
      from: 1800,
      to: 1899,
    });
    expect(isWideDate(date("BET 1800 AND 1899"))).toBe(true);
    expect(isWideDate(date("BET 1883 AND 1885"))).toBe(false);
    expect(isWideDate(date("BET 1840 AND 1850"))).toBe(false);
    expect(isWideDate(date("ABT 1750"))).toBe(false);
    expect(isWideDate(date("BEF 1768"))).toBe(false);
    expect(isWideDate(null)).toBe(false);
  });

  test("gives no age, which would read 0–199 years", () => {
    expect(ageBetween(date("BET 1800 AND 1899"), date("1870"))).toBeNull();
    expect(ageBetween(date("1800"), date("BET 1850 AND 1899"))).toBeNull();
    expect(ageBetween(date("BET 1800 AND 1802"), date("1870"))).not.toBeNull();
  });
});
