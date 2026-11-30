import { describe, expect, test } from "bun:test";

import { fromJdn, toJdn } from "../jdn";
import type { Calendar, DatePoint } from "../types";
import { CALENDARS, createGenerator } from "./generators";

const day = (
  calendar: Calendar,
  year: number,
  month: number,
  dayOfMonth: number
): number => {
  const range = toJdn({ calendar, day: dayOfMonth, month, year });
  expect(range.min).toBe(range.max);
  return range.min;
};

const complementaryDays = (year: number): number => {
  const range = toJdn({ calendar: "FRENCH_REPUBLICAN", month: 13, year });
  return range.max - range.min + 1;
};

const dayAfter = (point: DatePoint, calendar: Calendar): DatePoint =>
  fromJdn(toJdn(point).min + 1, calendar);

const gregorian = (year: number, month: number, dayOfMonth: number): number =>
  day("GREGORIAN", year, month, dayOfMonth);

describe("Gregorian and Julian calendars", () => {
  test("known Julian Day Numbers", () => {
    expect(gregorian(2000, 1, 1)).toBe(2_451_545);
    expect(gregorian(1582, 10, 15)).toBe(2_299_161);
    expect(day("JULIAN", 1582, 10, 5)).toBe(2_299_161);
    expect(day("JULIAN", 1582, 10, 4)).toBe(2_299_160);
    expect(gregorian(1, 1, 1)).toBe(1_721_426);
    expect(day("JULIAN", 1, 1, 1)).toBe(1_721_424);
    expect(gregorian(1858, 11, 17)).toBe(2_400_001);
    expect(gregorian(1970, 1, 1)).toBe(2_440_588);
  });

  test("JDN 0 is 1 January 4713 BCE (Julian)", () => {
    expect(fromJdn(0, "JULIAN")).toEqual({
      bce: true,
      calendar: "JULIAN",
      day: 1,
      month: 1,
      year: 4713,
    });
    expect(fromJdn(0)).toEqual({
      bce: true,
      calendar: "GREGORIAN",
      day: 24,
      month: 11,
      year: 4714,
    });
  });

  test("there is no year 0: 1 BCE is followed by 1 CE", () => {
    const lastDayBce = toJdn({
      bce: true,
      calendar: "JULIAN",
      day: 31,
      month: 12,
      year: 1,
    }).min;
    expect(lastDayBce + 1).toBe(day("JULIAN", 1, 1, 1));
    expect(toJdn({ bce: true, calendar: "JULIAN", year: 1 })).toEqual({
      max: lastDayBce,
      min: lastDayBce - 365,
    });
  });

  test("October revolution: 25 Oct 1917 Julian is 7 Nov 1917 Gregorian", () => {
    expect(day("JULIAN", 1917, 10, 25)).toBe(gregorian(1917, 11, 7));
  });

  test("leap years differ between the calendars", () => {
    expect(toJdn({ calendar: "GREGORIAN", month: 2, year: 1900 })).toEqual({
      max: gregorian(1900, 2, 28),
      min: gregorian(1900, 2, 1),
    });
    expect(toJdn({ calendar: "JULIAN", month: 2, year: 1900 })).toEqual({
      max: day("JULIAN", 1900, 2, 29),
      min: day("JULIAN", 1900, 2, 1),
    });
    expect(toJdn({ calendar: "GREGORIAN", month: 2, year: 2000 }).max).toBe(
      gregorian(2000, 2, 29)
    );
  });
});

describe("French Republican calendar", () => {
  test("anchors", () => {
    expect(day("FRENCH_REPUBLICAN", 1, 1, 1)).toBe(gregorian(1792, 9, 22));
    expect(day("FRENCH_REPUBLICAN", 8, 2, 18)).toBe(gregorian(1799, 11, 9));
    expect(day("FRENCH_REPUBLICAN", 2, 11, 9)).toBe(gregorian(1794, 7, 27));
    expect(day("FRENCH_REPUBLICAN", 14, 4, 10)).toBe(gregorian(1805, 12, 31));
  });

  test("every new year of the years the calendar was in use", () => {
    const newYears: [number, number, number][] = [
      [1, 1792, 22],
      [2, 1793, 22],
      [3, 1794, 22],
      [4, 1795, 23],
      [5, 1796, 22],
      [6, 1797, 22],
      [7, 1798, 22],
      [8, 1799, 23],
      [9, 1800, 23],
      [10, 1801, 23],
      [11, 1802, 23],
      [12, 1803, 24],
      [13, 1804, 23],
      [14, 1805, 23],
    ];
    for (const [year, gregorianYear, september] of newYears) {
      expect(day("FRENCH_REPUBLICAN", year, 1, 1)).toBe(
        gregorian(gregorianYear, 9, september)
      );
    }
  });

  test("years 3, 7 and 11 have six complementary days", () => {
    expect([1, 2, 3, 4, 7, 8, 11, 12, 14].map(complementaryDays)).toEqual([
      5, 5, 6, 5, 6, 5, 6, 5, 5,
    ]);
    expect(fromJdn(gregorian(1795, 9, 22), "FRENCH_REPUBLICAN")).toEqual({
      calendar: "FRENCH_REPUBLICAN",
      day: 6,
      month: 13,
      year: 3,
    });
  });
});

describe("Hebrew calendar", () => {
  test("anchors", () => {
    expect(day("HEBREW", 5784, 1, 1)).toBe(gregorian(2023, 9, 16));
    expect(day("HEBREW", 5784, 8, 15)).toBe(gregorian(2024, 4, 23));
    expect(day("HEBREW", 1, 1, 1)).toBe(
      toJdn({ bce: true, calendar: "JULIAN", day: 7, month: 10, year: 3761 })
        .min
    );
  });

  test("new years", () => {
    const newYears: [number, number, number, number][] = [
      [5700, 1939, 9, 14],
      [5760, 1999, 9, 11],
      [5780, 2019, 9, 30],
      [5783, 2022, 9, 26],
      [5785, 2024, 10, 3],
    ];
    for (const [year, gregorianYear, month, dayOfMonth] of newYears) {
      expect(day("HEBREW", year, 1, 1)).toBe(
        gregorian(gregorianYear, month, dayOfMonth)
      );
    }
  });

  test("holidays in common and leap years", () => {
    // Yom Kippur, first day of Hanukkah, Purim (common year, leap year).
    expect(day("HEBREW", 5784, 1, 10)).toBe(gregorian(2023, 9, 25));
    expect(day("HEBREW", 5784, 3, 25)).toBe(gregorian(2023, 12, 8));
    expect(day("HEBREW", 5783, 6, 14)).toBe(gregorian(2023, 3, 7));
    expect(day("HEBREW", 5784, 7, 14)).toBe(gregorian(2024, 3, 24));
  });

  test("Adar II of a common year is Adar", () => {
    expect(day("HEBREW", 5783, 7, 14)).toBe(day("HEBREW", 5783, 6, 14));
    expect(toJdn({ calendar: "HEBREW", month: 7, year: 5783 })).toEqual(
      toJdn({ calendar: "HEBREW", month: 6, year: 5783 })
    );
    expect(fromJdn(gregorian(2023, 3, 7), "HEBREW").month).toBe(6);
  });

  test("year lengths are the six legal ones", () => {
    const legal = new Set([353, 354, 355, 383, 384, 385]);
    for (let year = 5000; year < 6000; year += 1) {
      const range = toJdn({ calendar: "HEBREW", year });
      expect(legal.has(range.max - range.min + 1)).toBe(true);
    }
  });
});

describe("toJdn / fromJdn", () => {
  test("incomplete dates cover their month or year", () => {
    expect(toJdn({ calendar: "GREGORIAN", year: 1743 })).toEqual({
      max: gregorian(1743, 12, 31),
      min: gregorian(1743, 1, 1),
    });
    expect(toJdn({ calendar: "GREGORIAN", month: 3, year: 1743 })).toEqual({
      max: gregorian(1743, 3, 31),
      min: gregorian(1743, 3, 1),
    });
    expect(toJdn({ calendar: "GREGORIAN", month: 12, year: 1743 }).max).toBe(
      gregorian(1743, 12, 31)
    );
    // A day without a month cannot be placed and is ignored.
    expect(toJdn({ calendar: "GREGORIAN", day: 5, year: 1743 })).toEqual(
      toJdn({ calendar: "GREGORIAN", year: 1743 })
    );
  });

  test("a dual year is computed with its New Style year", () => {
    expect(
      toJdn({
        calendar: "JULIAN",
        day: 11,
        dualYear: 1732,
        month: 2,
        year: 1731,
      }).min
    ).toBe(gregorian(1732, 2, 22));
  });

  test("fromJdn defaults to the Gregorian calendar", () => {
    expect(fromJdn(2_451_545)).toEqual({
      calendar: "GREGORIAN",
      day: 1,
      month: 1,
      year: 2000,
    });
  });

  test("round trip for random days in every calendar", () => {
    const generator = createGenerator(1);
    for (const calendar of CALENDARS) {
      for (let run = 0; run < 3000; run += 1) {
        const jdn = generator.integer(-200_000, 3_500_000);
        const point = fromJdn(jdn, calendar);
        expect(toJdn(point)).toEqual({ max: jdn, min: jdn });
        expect(point.year).toBeGreaterThan(0);
      }
    }
  });

  test("consecutive days are consecutive dates", () => {
    for (const calendar of CALENDARS) {
      let point = fromJdn(2_300_000, calendar);
      for (let run = 0; run < 2000; run += 1) {
        const following = dayAfter(point, calendar);
        const sameMonth =
          following.month === point.month &&
          following.day === (point.day ?? 0) + 1;
        expect(sameMonth || following.day === 1).toBe(true);
        point = following;
      }
    }
  });
});
