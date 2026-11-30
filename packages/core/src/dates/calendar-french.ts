import { floorDiv, floorMod } from "./calendar-system";
import type { CalendarSystem } from "./calendar-system";

/** 1 Vendémiaire An I = 22 September 1792 (Gregorian). */
const EPOCH = 2_375_840;
const DAYS_PER_MONTH = 30;
const MONTH_COUNT = 13;
const DAYS_PER_COMMON_YEAR = 365;
const MEAN_YEAR = 365.2425;
/** First year that follows Romme's arithmetic rule. */
const ROMME_START = 20;

const rommeLeapYearsThrough = (year: number): number =>
  floorDiv(year, 4) - floorDiv(year, 100) + floorDiv(year, 400);

/*
 * Leap years while the calendar was in force were 3, 7 and 11 (15 was
 * planned), fixed by the autumn equinox in Paris. From year 20 on we follow
 * Romme's proposed rule (every 4th year, except centuries not divisible by
 * 400), the usual convention for proleptic republican dates.
 */
const leapYearsBefore = (year: number): number =>
  year < ROMME_START ? floorDiv(year, 4) : rommeLeapYearsThrough(year - 1);

const yearStart = (year: number): number =>
  EPOCH + DAYS_PER_COMMON_YEAR * (year - 1) + leapYearsBefore(year);

const toJdn = (year: number, month: number, day: number): number =>
  yearStart(year) + DAYS_PER_MONTH * (month - 1) + day - 1;

const yearOfJdn = (jdn: number): number => {
  let year = Math.floor((jdn - EPOCH) / MEAN_YEAR) + 1;
  while (yearStart(year + 1) <= jdn) {
    year += 1;
  }
  while (yearStart(year) > jdn) {
    year -= 1;
  }
  return year;
};

export const frenchSystem: CalendarSystem = {
  daysInMonth: (year, month) =>
    month < MONTH_COUNT
      ? DAYS_PER_MONTH
      : yearStart(year + 1) - toJdn(year, MONTH_COUNT, 1),
  fromJdn: (jdn) => {
    const year = yearOfJdn(jdn);
    const dayOfYear = jdn - yearStart(year);
    return {
      day: floorMod(dayOfYear, DAYS_PER_MONTH) + 1,
      month: floorDiv(dayOfYear, DAYS_PER_MONTH) + 1,
      year,
    };
  },
  monthCount: MONTH_COUNT,
  toJdn,
};
