import { toCanonical } from "./canonical";
import { gregorianFromJdn, toJdn } from "./jdn";
import type { DatePoint, HistoricalDate, JdnRange } from "./types";

/**
 * Width of the window assumed on the open side of "before", "after" and
 * open-ended periods: 25 Julian years, about one generation.
 */
export const OPEN_BOUND_WINDOW_DAYS = 9131;

const beforeRange = (anchor: JdnRange): JdnRange => ({
  max: anchor.min - 1,
  min: anchor.min - OPEN_BOUND_WINDOW_DAYS,
});

const afterRange = (anchor: JdnRange): JdnRange => ({
  max: anchor.max + OPEN_BOUND_WINDOW_DAYS,
  min: anchor.max + 1,
});

const spanOf = (from: JdnRange, to: JdnRange): JdnRange => ({
  max: Math.max(from.max, to.max),
  min: Math.min(from.min, to.min),
});

const periodRange = (
  from: DatePoint | undefined,
  to: DatePoint | undefined
): JdnRange | null => {
  if (from && to) {
    return spanOf(toJdn(from), toJdn(to));
  }
  if (from) {
    const start = toJdn(from);
    return { max: start.max + OPEN_BOUND_WINDOW_DAYS, min: start.min };
  }
  if (to) {
    const end = toJdn(to);
    return { max: end.max, min: end.min - OPEN_BOUND_WINDOW_DAYS };
  }
  return null;
};

/**
 * Range of Julian Day Numbers a date may fall in; `null` for text-only
 * dates and empty periods.
 *
 * - point: the days the (possibly incomplete) date covers. The qualifier
 *   does not widen it: "ABT 1750" covers the year 1750.
 * - before X: the 25 years (`OPEN_BOUND_WINDOW_DAYS`) that end the day
 *   before X starts. The upper bound is exact, the lower one a convention:
 *   wide enough to cover the usual genealogical "before" (one generation),
 *   narrow enough that `ORDER BY date_sort_min` keeps the date near X.
 * - after X: the 25 years that start the day after X ends.
 * - between X and Y, from X to Y: first day of X to last day of Y.
 * - from X (open end): start of X to 25 years after X; until Y: 25 years
 *   before Y to the end of Y.
 */
export const sortRange = (date: HistoricalDate): JdnRange | null => {
  if (date.kind === "point") {
    return toJdn(date.date);
  }
  if (date.kind === "before") {
    return beforeRange(toJdn(date.date));
  }
  if (date.kind === "after") {
    return afterRange(toJdn(date.date));
  }
  if (date.kind === "between") {
    return spanOf(toJdn(date.from), toJdn(date.to));
  }
  if (date.kind === "period") {
    return periodRange(date.from, date.to);
  }
  return null;
};

/**
 * Nothing says how early (or how late) the date may be: the side that
 * `sortRange` ends after `OPEN_BOUND_WINDOW_DAYS`. Whoever asks whether two
 * dates contradict each other must ask here first: "after 1900" does not
 * speak against 1930.
 */
export const isOpenBefore = (date: HistoricalDate): boolean =>
  date.kind === "before" || (date.kind === "period" && !date.from);

export const isOpenAfter = (date: HistoricalDate): boolean =>
  date.kind === "after" || (date.kind === "period" && !date.to);

const midpoint = (range: JdnRange): number =>
  Math.floor((range.min + range.max) / 2);

/** The range whose midpoint names the year of a date. */
const yearAnchor = (date: HistoricalDate): JdnRange | null => {
  if (
    date.kind === "point" ||
    date.kind === "before" ||
    date.kind === "after"
  ) {
    return toJdn(date.date);
  }
  if (date.kind === "between") {
    return spanOf(toJdn(date.from), toJdn(date.to));
  }
  if (date.kind === "period") {
    const start = date.from ?? date.to;
    return start ? toJdn(start) : null;
  }
  return null;
};

/**
 * More years than this between the first and the last year a date allows,
 * and it names no year: "between 1800 and 1899" is the 19th century, not
 * 1849. Such a date is shown by its century and gives no age.
 */
export const WIDE_DATE_YEARS = 10;

/** The year people say for an astronomical one, which counts a year 0. */
export const saidYear = (year: number): number => (year > 0 ? year : year - 1);

/** The year of a day as people say it: -44 for 44 BCE, and no year 0. */
export const yearOfDay = (jdn: number): number =>
  saidYear(gregorianFromJdn(jdn).year);

/**
 * The first and the last proleptic Gregorian year a date names: the same
 * year for a point, "before" or "after", the years of both ends for
 * "between", the years of the start of a period. `null` without a date.
 */
export const yearSpanOf = (
  date: HistoricalDate | null | undefined
): { from: number; to: number } | null => {
  const anchor = date ? yearAnchor(date) : null;
  return anchor
    ? { from: yearOfDay(anchor.min), to: yearOfDay(anchor.max) }
    : null;
};

const isWideSpan = (span: { from: number; to: number }): boolean =>
  span.to - span.from > WIDE_DATE_YEARS;

/** Whether a date leaves more than `WIDE_DATE_YEARS` years open. */
export const isWideDate = (
  date: HistoricalDate | null | undefined
): boolean => {
  const span = yearSpanOf(date);
  return span !== null && isWideSpan(span);
};

/**
 * Proleptic Gregorian year of a date, for lifespans like "1743–1810": the
 * year at the midpoint of a point or of a "between" range, the year of the
 * given bound for "before"/"after", and the starting year of a period.
 * Years BCE are negative (44 BCE is -44). `null` without a date, and for
 * one that names no year ("between 1800 and 1899", `isWideDate`), so no
 * view shows a year the date does not give.
 */
export const yearOf = (
  date: HistoricalDate | null | undefined
): number | null => {
  const anchor = date ? yearAnchor(date) : null;
  if (
    !anchor ||
    isWideSpan({
      from: yearOfDay(anchor.min),
      to: yearOfDay(anchor.max),
    })
  ) {
    return null;
  }
  return yearOfDay(midpoint(anchor));
};

/** Whole years from one day to another, by birthday arithmetic. */
export const completedYears = (from: number, to: number): number => {
  const start = gregorianFromJdn(from);
  const end = gregorianFromJdn(to);
  const beforeAnniversary =
    end.month < start.month ||
    (end.month === start.month && end.day < start.day);
  return end.year - start.year - (beforeAnniversary ? 1 : 0);
};

const isExactDay = (date: HistoricalDate, range: JdnRange): boolean =>
  date.kind === "point" &&
  date.qualifier === "EXACT" &&
  range.min === range.max;

/**
 * Age in completed years between two dates, e.g. birth and death.
 * `minYears`/`maxYears` follow from the sort ranges; `years` is exact for
 * two exact full dates and otherwise the estimate between the midpoints of
 * the ranges (`approximate` is then true). `null` when either date has no
 * range, is wide (`isWideDate`: an age of "0–199" says nothing) or `to`
 * lies entirely before `from`.
 */
export const ageBetween = (
  from: HistoricalDate,
  to: HistoricalDate
): {
  years: number;
  minYears: number;
  maxYears: number;
  approximate: boolean;
} | null => {
  const start = sortRange(from);
  const end = sortRange(to);
  if (
    !(start && end) ||
    end.max < start.min ||
    isWideDate(from) ||
    isWideDate(to)
  ) {
    return null;
  }
  const maxYears = completedYears(start.min, end.max);
  const minYears = end.min > start.max ? completedYears(start.max, end.min) : 0;
  const approximate = !(isExactDay(from, start) && isExactDay(to, end));
  // The middle of a leap year falls a day earlier: "1911" to "2000" is as
  // long as "1912" to "2001".
  const estimate = completedYears(
    midpoint(start),
    midpoint(end) + (approximate ? 1 : 0)
  );
  return {
    approximate,
    maxYears,
    minYears,
    years: Math.min(Math.max(estimate, minYears), maxYears),
  };
};

/**
 * Chronological order by `sortRange`: earlier start first, then earlier
 * end. Dates without a range (text, `null`) sort last.
 */
export const compareDates = (
  a: HistoricalDate | null | undefined,
  b: HistoricalDate | null | undefined
): number => {
  const left = a ? sortRange(a) : null;
  const right = b ? sortRange(b) : null;
  if (!(left && right)) {
    return Number(left === null) - Number(right === null);
  }
  return left.min - right.min || left.max - right.max;
};

/** The three SQLite columns a date is stored in. */
export const dateToColumns = (
  date: HistoricalDate | null
): {
  dateValue: string | null;
  dateSortMin: number | null;
  dateSortMax: number | null;
} => {
  if (!date) {
    return { dateSortMax: null, dateSortMin: null, dateValue: null };
  }
  const range = sortRange(date);
  return {
    dateSortMax: range?.max ?? null,
    dateSortMin: range?.min ?? null,
    dateValue: toCanonical(date),
  };
};
