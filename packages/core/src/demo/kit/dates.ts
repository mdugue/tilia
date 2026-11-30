import { fromJdn, sortRange, toJdn } from "../../dates";
import type { Calendar, DatePoint, HistoricalDate } from "../../dates";

/*
 * The generators think in Julian Day Numbers (one integer per day) and turn
 * them into `HistoricalDate` values only when a row is written.
 */

export const DAYS_PER_YEAR = 365.2425;

export const jdnOf = (year: number, month = 1, day = 1): number =>
  toJdn({ calendar: "GREGORIAN", day, month, year }).min;

export const yearOfJdn = (jdn: number): number => fromJdn(jdn).year;

export const yearsToDays = (years: number): number =>
  Math.round(years * DAYS_PER_YEAR);

/** Completed years between two days. */
export const ageAt = (birth: number, day: number): number =>
  Math.floor((day - birth) / DAYS_PER_YEAR);

const point = (date: DatePoint): HistoricalDate => ({
  date,
  kind: "point",
  qualifier: "EXACT",
});

export const exactDay = (
  jdn: number,
  calendar: Calendar = "GREGORIAN"
): HistoricalDate => point(fromJdn(jdn, calendar));

const yearPoint = (jdn: number): DatePoint => ({
  calendar: "GREGORIAN",
  year: yearOfJdn(jdn),
});

export const yearOnly = (jdn: number): HistoricalDate => point(yearPoint(jdn));

export const monthOnly = (jdn: number): HistoricalDate => {
  const { month, year } = fromJdn(jdn);
  return point({ calendar: "GREGORIAN", month, year });
};

export const aboutYear = (jdn: number): HistoricalDate => ({
  date: yearPoint(jdn),
  kind: "point",
  qualifier: "ABOUT",
});

export const calculatedYear = (jdn: number): HistoricalDate => ({
  date: yearPoint(jdn),
  kind: "point",
  qualifier: "CALCULATED",
});

export const estimatedYear = (jdn: number): HistoricalDate => ({
  date: yearPoint(jdn),
  kind: "point",
  qualifier: "ESTIMATED",
});

/** "before <year after the true one>": always contains the true day. */
export const beforeYear = (
  jdn: number,
  slackYears: number
): HistoricalDate => ({
  date: { calendar: "GREGORIAN", year: yearOfJdn(jdn) + slackYears },
  kind: "before",
});

export const afterYear = (jdn: number, slackYears: number): HistoricalDate => ({
  date: { calendar: "GREGORIAN", year: yearOfJdn(jdn) - slackYears },
  kind: "after",
});

export const betweenYears = (
  jdn: number,
  before: number,
  after: number
): HistoricalDate => ({
  from: { calendar: "GREGORIAN", year: yearOfJdn(jdn) - before },
  kind: "between",
  to: { calendar: "GREGORIAN", year: yearOfJdn(jdn) + after },
});

export const periodOfYears = (from: number, to: number): HistoricalDate => ({
  from: { calendar: "GREGORIAN", year: from },
  kind: "period",
  to: { calendar: "GREGORIAN", year: to },
});

/** The single day a date names, or `null` when it is not exact to the day. */
export const exactJdnOf = (date: HistoricalDate | null): number | null => {
  const range = date ? sortRange(date) : null;
  return range && range.min === range.max ? range.min : null;
};

/** Middle of the range a date covers; `null` for text-only dates. */
export const midJdnOf = (date: HistoricalDate | null): number | null => {
  const range = date ? sortRange(date) : null;
  return range ? Math.floor((range.min + range.max) / 2) : null;
};

/** The calendar a point date is written in (Gregorian for all others). */
export const calendarOf = (date: HistoricalDate | null): Calendar =>
  date?.kind === "point" ? date.date.calendar : "GREGORIAN";
