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
 * Proleptic Gregorian year of a date, for lifespans like "1743–1810": the
 * year at the midpoint of a point or of a "between" range, the year of the
 * given bound for "before"/"after", and the starting year of a period.
 * Years BCE are negative (44 BCE is -44); `null` without a date.
 */
export const yearOf = (
  date: HistoricalDate | null | undefined
): number | null => {
  const anchor = date ? yearAnchor(date) : null;
  if (!anchor) {
    return null;
  }
  const { year } = gregorianFromJdn(midpoint(anchor));
  return year > 0 ? year : year - 1;
};

/** Whole years from one day to another, by birthday arithmetic. */
const completedYears = (from: number, to: number): number => {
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
 * range or `to` lies entirely before `from`.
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
  if (!(start && end) || end.max < start.min) {
    return null;
  }
  const maxYears = completedYears(start.min, end.max);
  const minYears = end.min > start.max ? completedYears(start.max, end.min) : 0;
  const estimate = completedYears(midpoint(start), midpoint(end));
  return {
    approximate: !(isExactDay(from, start) && isExactDay(to, end)),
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
