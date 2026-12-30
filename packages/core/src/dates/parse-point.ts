import { expandDualYear } from "./dual-year";
import { lookupMonth, monthCount } from "./months";
import { fromRoman } from "./roman";
import type { Calendar, DateLocale, DatePoint } from "./types";

interface YearFields {
  year: number;
  dualYear?: number;
}

interface PointFields extends YearFields {
  calendar: Calendar;
  month?: number;
  day?: number;
}

const YEAR = /^\d{1,4}$/u;
const SHORT_NUMBER = /^\d{1,2}$/u;
const MAX_DAY = 31;
const CIVIL_MONTHS = 12;
const ISO_YEAR_LENGTH = 4;
const MONTH_YEAR_PARTS = 2;
const FULL_DATE_PARTS = 3;
const MIN_SLASH_YEAR_LENGTH = 3;

/**
 * "27,06,1942": the decimal key of a German number pad types a comma, so a
 * date typed there has commas where the dots belong.
 */
const NUMPAD_POINT = /^\d{1,2},\d{1,2},\d{1,4}$/u;

/** Separators of all-numeric dates, tried in this order. */
const SEPARATORS = [".", "-", "/"] as const;

const CALENDAR_TOKENS = new Map<string, Calendar>([
  ["@french", "FRENCH_REPUBLICAN"],
  ["@gregorian", "GREGORIAN"],
  ["@hebrew", "HEBREW"],
  ["@julian", "JULIAN"],
  ["french_r", "FRENCH_REPUBLICAN"],
  ["gregorian", "GREGORIAN"],
  ["hebrew", "HEBREW"],
  ["julian", "JULIAN"],
]);

const BCE_TOKENS = new Set(["@bce", "bc", "bce"]);
const CE_TOKENS = new Set(["@ce", "ad", "ce"]);

/** Words that may sit inside a date without changing it ("an 3"). */
const FILLER_TOKENS = new Set([
  "an",
  "of",
  "the",
  "dem",
  "den",
  "am",
  "im",
  "de",
  "del",
  "do",
  "el",
  "le",
]);

const parsePositive = (pattern: RegExp, token: string): number | null => {
  if (!pattern.test(token)) {
    return null;
  }
  const value = Number(token);
  return value >= 1 ? value : null;
};

const parseDay = (token: string): number | null => {
  const day = parsePositive(SHORT_NUMBER, token);
  return day !== null && day <= MAX_DAY ? day : null;
};

/** A year in digits, or a Roman numeral in the French Republican calendar. */
const parseSimpleYear = (
  token: string,
  calendar: Calendar | undefined
): number | null => {
  const year = parsePositive(YEAR, token);
  if (year !== null || calendar !== "FRENCH_REPUBLICAN") {
    return year;
  }
  return fromRoman(token);
};

/** A year, optionally double-dated ("1731/32", "1731/2", "1731/1732"). */
const parseYearToken = (
  token: string,
  calendar: Calendar | undefined
): YearFields | null => {
  const [yearText = "", suffix, ...extra] = token.split("/");
  if (extra.length > 0) {
    return null;
  }
  if (suffix === undefined) {
    const simple = parseSimpleYear(yearText, calendar);
    return simple === null ? null : { year: simple };
  }
  const year = parsePositive(YEAR, yearText);
  if (year === null || !YEAR.test(suffix)) {
    return null;
  }
  const dualYear = expandDualYear(year, suffix);
  return dualYear === year + 1 ? { dualYear, year } : null;
};

type NumberOrder = "day-first" | "month-first" | "strict-day-first";

/**
 * Puts two numbers in day/month order. Unless the order is strict, a number
 * that cannot be a month settles it ("25/12/1850" and "12/25/1850").
 */
const resolveDayMonth = (
  first: number,
  second: number,
  order: NumberOrder
): { day: number; month: number } => {
  const flexible = order !== "strict-day-first";
  const firstMustBeDay = first > CIVIL_MONTHS && second <= CIVIL_MONTHS;
  const secondMustBeDay = second > CIVIL_MONTHS && first <= CIVIL_MONTHS;
  const firstIsDay =
    order === "month-first" ? firstMustBeDay : !(flexible && secondMustBeDay);
  return firstIsDay
    ? { day: first, month: second }
    : { day: second, month: first };
};

const LOCALE_ORDERS: Record<DateLocale, NumberOrder> = {
  de: "day-first",
  en: "month-first",
  es: "day-first",
  fr: "day-first",
  pt: "day-first",
};

const buildNumeric = (
  calendar: Calendar | undefined,
  year: YearFields | null,
  month: number | null,
  day: number | null | undefined
): PointFields | null => {
  const resolved = calendar ?? "GREGORIAN";
  if (!year || month === null || day === null) {
    return null;
  }
  if (month > monthCount(resolved)) {
    return null;
  }
  return day === undefined
    ? { calendar: resolved, month, ...year }
    : { calendar: resolved, day, month, ...year };
};

const parseDayMonthYear = (
  parts: readonly string[],
  calendar: Calendar | undefined,
  order: NumberOrder
): PointFields | null => {
  const [firstText = "", secondText = "", yearText = ""] = parts;
  const first = parseDay(firstText);
  const second = parseDay(secondText);
  if (first === null || second === null) {
    return null;
  }
  const { day, month } = resolveDayMonth(first, second, order);
  return buildNumeric(calendar, parseYearToken(yearText, calendar), month, day);
};

const parseNumericParts = (
  parts: readonly string[],
  separator: string,
  calendar: Calendar | undefined,
  locale: DateLocale
): PointFields | null => {
  const [first = "", second = "", third = ""] = parts;
  if (parts.length === MONTH_YEAR_PARTS && separator !== "-") {
    // "12/5" is more likely a month and a day than December of the year 5.
    const isYear = separator === "." || second.length >= MIN_SLASH_YEAR_LENGTH;
    const year = isYear ? parseYearToken(second, calendar) : null;
    return buildNumeric(calendar, year, parseDay(first), undefined);
  }
  if (parts.length !== FULL_DATE_PARTS) {
    return null;
  }
  if (separator === "-" && first.length === ISO_YEAR_LENGTH) {
    const year = parseYearToken(first, calendar);
    return buildNumeric(calendar, year, parseDay(second), parseDay(third));
  }
  const order = separator === "." ? "strict-day-first" : LOCALE_ORDERS[locale];
  return parseDayMonthYear(parts, calendar, order);
};

/** "1743", "12.3.1743", "03.1743", "3/12/1743", "1743-03-12". */
const parseSingleToken = (
  token: string,
  calendar: Calendar | undefined,
  locale: DateLocale
): PointFields | null => {
  const year = parseYearToken(token, calendar);
  if (year) {
    return { calendar: calendar ?? "GREGORIAN", ...year };
  }
  if (NUMPAD_POINT.test(token)) {
    return parseNumericParts(token.split(","), ".", calendar, locale);
  }
  for (const separator of SEPARATORS) {
    const parts = token.split(separator);
    if (parts.length > 1) {
      return parseNumericParts(parts, separator, calendar, locale);
    }
  }
  return null;
};

/** A date with a month name: "März 1743", "12 March 1743". */
const parseNamed = (
  tokens: { day?: string; month: string; year: string },
  calendar: Calendar | undefined
): PointFields | null => {
  const month = lookupMonth(tokens.month, calendar);
  const year = month && parseYearToken(tokens.year, month.calendar);
  if (!(month && year)) {
    return null;
  }
  if (tokens.day === undefined) {
    return { ...month, ...year };
  }
  const day = parseDay(tokens.day);
  return day === null ? null : { ...month, ...year, day };
};

const parseFields = (
  tokens: readonly string[],
  calendar: Calendar | undefined,
  locale: DateLocale
): PointFields | null => {
  const [first, second, third, ...extra] = tokens;
  if (first === undefined || extra.length > 0) {
    return null;
  }
  if (second === undefined) {
    return parseSingleToken(first, calendar, locale);
  }
  if (third === undefined) {
    return parseNamed({ month: first, year: second }, calendar);
  }
  return (
    parseNamed({ day: first, month: second, year: third }, calendar) ??
    parseNamed({ day: second, month: first, year: third }, calendar) ??
    parseDayMonthYear(tokens, calendar, LOCALE_ORDERS[locale])
  );
};

/** Removes a calendar keyword or marker at either end of the point. */
const takeCalendar = (
  tokens: readonly string[]
): { calendar: Calendar | undefined; rest: readonly string[] } => {
  const leading = CALENDAR_TOKENS.get(tokens[0] ?? "");
  if (leading) {
    return { calendar: leading, rest: tokens.slice(1) };
  }
  const trailing = CALENDAR_TOKENS.get(tokens.at(-1) ?? "");
  return trailing
    ? { calendar: trailing, rest: tokens.slice(0, -1) }
    : { calendar: undefined, rest: tokens };
};

type Era = "after" | "before";

/** Removes an epoch suffix: "v. Chr.", "BC", "BCE", "n. Chr.", "AD". */
const takeEra = (
  tokens: readonly string[]
): { era: Era | undefined; rest: readonly string[] } => {
  const last = tokens.at(-1) ?? "";
  if (BCE_TOKENS.has(last)) {
    return { era: "before", rest: tokens.slice(0, -1) };
  }
  return CE_TOKENS.has(last)
    ? { era: "after", rest: tokens.slice(0, -1) }
    : { era: undefined, rest: tokens };
};

/**
 * "12.5." and "May 5" are a day without a year, not a month of the year 5.
 * That one is written with its era ("Mai 5 n. Chr."), or with its calendar.
 */
const isDayRather = ({ calendar, day, dualYear, month, year }: PointFields) =>
  calendar === "GREGORIAN" &&
  month !== undefined &&
  day === undefined &&
  dualYear === undefined &&
  year <= MAX_DAY;

/** How a text is read: its number order, and whether it always names a year. */
export interface Reading {
  locale: DateLocale;
  /** So it is in a file: "MAY 5" is a month of the year 5 there. */
  namesYear?: boolean;
}

/**
 * Parses one date point from normalized tokens (lower-case, no diacritics,
 * no trailing punctuation). Numeric day/month order follows the locale.
 */
export const parsePoint = (
  tokens: readonly string[],
  { locale, namesYear = false }: Reading
): DatePoint | null => {
  const { calendar, rest } = takeCalendar(tokens);
  const { era, rest: core } = takeEra(rest);
  const fields = parseFields(
    core.filter((token) => !FILLER_TOKENS.has(token)),
    calendar,
    locale
  );
  if (!fields || !(namesYear || calendar || era || !isDayRather(fields))) {
    return null;
  }
  return era === "before" ? { ...fields, bce: true } : fields;
};
