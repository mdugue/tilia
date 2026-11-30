import { floorDiv, floorMod } from "./calendar-system";
import type { CalendarSystem } from "./calendar-system";

/** 1 Tishrei AM 1 = 7 October 3761 BCE (Julian). */
const EPOCH = 347_998;
const MONTH_COUNT = 13;
const ADAR = 6;
const ADAR_II = 7;
const MEAN_YEAR = 365.2468;
const PARTS_PER_DAY = 25_920;
const LONG_CHESHVAN_REMAINDER = 5;
const SHORT_KISLEV_REMAINDER = 3;

const isLeapYear = (year: number): boolean => floorMod(7 * year + 1, 19) < 7;

/*
 * Days from the epoch to the molad-based new year, before the two
 * year-length postponements (Dershowitz & Reingold, "Calendrical
 * Calculations").
 */
const elapsedDays = (year: number): number => {
  const months = floorDiv(235 * year - 234, 19);
  const parts = 12_084 + 13_753 * months;
  const day = 29 * months + floorDiv(parts, PARTS_PER_DAY);
  return floorMod(3 * (day + 1), 7) < 3 ? day + 1 : day;
};

/** Keeps year lengths out of the impossible 356 and 382 days. */
const yearLengthCorrection = (year: number): number => {
  const present = elapsedDays(year);
  if (elapsedDays(year + 1) - present === 356) {
    return 2;
  }
  return present - elapsedDays(year - 1) === 382 ? 1 : 0;
};

const newYear = (year: number): number =>
  EPOCH + elapsedDays(year) + yearLengthCorrection(year);

/** Month lengths from Tishrei; Adar II has no days in a common year. */
const monthLengths = (year: number): number[] => {
  const remainder = (newYear(year + 1) - newYear(year)) % 10;
  const leap = isLeapYear(year);
  return [
    30,
    remainder === LONG_CHESHVAN_REMAINDER ? 30 : 29,
    remainder === SHORT_KISLEV_REMAINDER ? 29 : 30,
    29,
    30,
    leap ? 30 : 29,
    leap ? 29 : 0,
    30,
    29,
    30,
    29,
    30,
    29,
  ];
};

/** In a common year "Adar II" simply means Adar. */
const existingMonth = (year: number, month: number): number =>
  month === ADAR_II && !isLeapYear(year) ? ADAR : month;

const toJdn = (year: number, month: number, day: number): number => {
  let jdn = newYear(year) + day - 1;
  for (const length of monthLengths(year).slice(
    0,
    existingMonth(year, month) - 1
  )) {
    jdn += length;
  }
  return jdn;
};

const yearOfJdn = (jdn: number): number => {
  let year = Math.floor((jdn - EPOCH) / MEAN_YEAR) + 1;
  while (newYear(year + 1) <= jdn) {
    year += 1;
  }
  while (newYear(year) > jdn) {
    year -= 1;
  }
  return year;
};

export const hebrewSystem: CalendarSystem = {
  daysInMonth: (year, month) =>
    monthLengths(year)[existingMonth(year, month) - 1] ?? 0,
  fromJdn: (jdn) => {
    const year = yearOfJdn(jdn);
    let remaining = jdn - newYear(year);
    let month = 1;
    for (const length of monthLengths(year)) {
      if (remaining < length) {
        break;
      }
      remaining -= length;
      month += 1;
    }
    return { day: remaining + 1, month, year };
  },
  monthCount: MONTH_COUNT,
  toJdn,
};
