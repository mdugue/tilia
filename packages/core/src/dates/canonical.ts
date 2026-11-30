import { dualYearSuffix, expandDualYear } from "./dual-year";
import { monthCode, monthFromCode } from "./months";
import type {
  Calendar,
  DatePoint,
  DateQualifier,
  HistoricalDate,
} from "./types";

/*
 * Canonical storage grammar (GEDCOM 7 date syntax plus dual years, a BCE
 * epoch on every calendar and an inline phrase):
 *
 *   value  = "(" text ")" | body [" (" phrase ")"]
 *   body   = [("ABT" | "CAL" | "EST") " "] point
 *          | ("BEF" | "AFT") " " point
 *          | "BET " point " AND " point
 *          | "FROM " point [" TO " point] | "TO " point | "FROM TO"
 *   point  = [calendar " "] [[day " "] month " "] year ["/" dual] [" BCE"]
 *
 * `calendar` is JULIAN, FRENCH_R or HEBREW (Gregorian is implied) and
 * `month` the GEDCOM month code of that calendar. A body never contains a
 * parenthesis, so the first "(" always starts the phrase.
 */

export type Dialect = "canonical" | "5.5.1" | "7.0";

const DIGITS = /^\d+$/u;
const MAX_POINT_FIELDS = 3;

const CALENDAR_KEYWORDS: Record<Calendar, string> = {
  FRENCH_REPUBLICAN: "FRENCH_R",
  GREGORIAN: "",
  HEBREW: "HEBREW",
  JULIAN: "JULIAN",
};

const CALENDAR_ESCAPES: Record<Calendar, string> = {
  FRENCH_REPUBLICAN: "@#DFRENCH R@",
  GREGORIAN: "",
  HEBREW: "@#DHEBREW@",
  JULIAN: "@#DJULIAN@",
};

const KEYWORD_CALENDARS = new Map<string, Calendar>([
  ["FRENCH_R", "FRENCH_REPUBLICAN"],
  ["HEBREW", "HEBREW"],
  ["JULIAN", "JULIAN"],
]);

const QUALIFIER_KEYWORDS: Record<DateQualifier, string> = {
  ABOUT: "ABT",
  CALCULATED: "CAL",
  ESTIMATED: "EST",
  EXACT: "",
};

const KEYWORD_QUALIFIERS = new Map<string, DateQualifier>([
  ["ABT", "ABOUT"],
  ["CAL", "CALCULATED"],
  ["EST", "ESTIMATED"],
]);

const BCE_KEYWORD = "BCE";
const BCE_KEYWORD_551 = "B.C.";
const EMPTY_PERIOD = "FROM TO";

const joinWords = (words: readonly string[]): string =>
  words.filter((word) => word !== "").join(" ");

const yearToString = (point: DatePoint, dialect: Dialect): string => {
  if (point.dualYear === undefined) {
    return String(point.year);
  }
  if (dialect === "7.0") {
    return String(point.dualYear);
  }
  return `${point.year}/${dualYearSuffix(point.year, point.dualYear)}`;
};

/** One point in canonical or GEDCOM syntax. */
export const pointToString = (point: DatePoint, dialect: Dialect): string => {
  const is551 = dialect === "5.5.1";
  const calendars = is551 ? CALENDAR_ESCAPES : CALENDAR_KEYWORDS;
  const month = monthCode(point.calendar, point.month);
  const hasDay = month !== undefined && point.day !== undefined;
  const bce = is551 ? BCE_KEYWORD_551 : BCE_KEYWORD;
  return joinWords([
    calendars[point.calendar],
    hasDay ? String(point.day) : "",
    month ?? "",
    yearToString(point, dialect),
    point.bce ? bce : "",
  ]);
};

const periodToString = (
  from: DatePoint | undefined,
  to: DatePoint | undefined,
  dialect: Dialect
): string => {
  if (!(from || to)) {
    return dialect === "canonical" ? EMPTY_PERIOD : "";
  }
  return joinWords([
    from ? `FROM ${pointToString(from, dialect)}` : "",
    to ? `TO ${pointToString(to, dialect)}` : "",
  ]);
};

/** The date without its phrase, in canonical or GEDCOM syntax. */
export const bodyToString = (
  date: Exclude<HistoricalDate, { kind: "text" }>,
  dialect: Dialect
): string => {
  if (date.kind === "point") {
    return joinWords([
      QUALIFIER_KEYWORDS[date.qualifier],
      pointToString(date.date, dialect),
    ]);
  }
  if (date.kind === "before") {
    return `BEF ${pointToString(date.date, dialect)}`;
  }
  if (date.kind === "after") {
    return `AFT ${pointToString(date.date, dialect)}`;
  }
  if (date.kind === "between") {
    const from = pointToString(date.from, dialect);
    return `BET ${from} AND ${pointToString(date.to, dialect)}`;
  }
  return periodToString(date.from, date.to, dialect);
};

/**
 * Deterministic storage form of a date; `fromCanonical` is its exact
 * inverse. Text-only dates are stored as "(text)".
 */
export const toCanonical = (date: HistoricalDate): string => {
  if (date.kind === "text") {
    return `(${date.text})`;
  }
  const body = bodyToString(date, "canonical");
  return date.phrase === undefined ? body : `${body} (${date.phrase})`;
};

const parseYear = (
  token: string
): { year: number; dualYear?: number } | null => {
  const [yearText = "", suffix, ...extra] = token.split("/");
  if (!DIGITS.test(yearText) || extra.length > 0) {
    return null;
  }
  const year = Number(yearText);
  if (suffix === undefined) {
    return { year };
  }
  return DIGITS.test(suffix)
    ? { dualYear: expandDualYear(year, suffix), year }
    : null;
};

const parseDayAndMonth = (
  calendar: Calendar,
  fields: readonly string[]
): { day?: number; month?: number } | null => {
  const monthToken = fields.at(-1);
  if (monthToken === undefined) {
    return {};
  }
  const month = monthFromCode(calendar, monthToken);
  if (month === undefined) {
    return null;
  }
  const [dayToken] = fields;
  if (fields.length === 1 || dayToken === undefined) {
    return { month };
  }
  return DIGITS.test(dayToken) ? { day: Number(dayToken), month } : null;
};

/** Strict parser for one canonical point. */
export const parseCanonicalPoint = (
  tokens: readonly string[]
): DatePoint | null => {
  const explicit = KEYWORD_CALENDARS.get(tokens[0] ?? "");
  const calendar = explicit ?? "GREGORIAN";
  const bce = tokens.at(-1) === BCE_KEYWORD;
  const fields = tokens.slice(explicit ? 1 : 0, bce ? -1 : undefined);
  if (fields.length === 0 || fields.length > MAX_POINT_FIELDS) {
    return null;
  }
  const year = parseYear(fields.at(-1) ?? "");
  const dayAndMonth = parseDayAndMonth(calendar, fields.slice(0, -1));
  if (!(year && dayAndMonth)) {
    return null;
  }
  return { calendar, ...dayAndMonth, ...year, ...(bce ? { bce } : {}) };
};

type DateBody = Exclude<HistoricalDate, { kind: "text" }>;

const parseBetween = (tokens: readonly string[]): DateBody | null => {
  const separator = tokens.indexOf("AND");
  const from = parseCanonicalPoint(tokens.slice(0, Math.max(separator, 0)));
  const to = parseCanonicalPoint(tokens.slice(separator + 1));
  return separator !== -1 && from && to ? { from, kind: "between", to } : null;
};

const parsePeriodFrom = (tokens: readonly string[]): DateBody | null => {
  const separator = tokens.indexOf("TO");
  if (separator === -1) {
    const from = parseCanonicalPoint(tokens);
    return from && { from, kind: "period" };
  }
  const from = parseCanonicalPoint(tokens.slice(0, separator));
  const to = parseCanonicalPoint(tokens.slice(separator + 1));
  return from && to && { from, kind: "period", to };
};

const parseBounded = (
  kind: "before" | "after" | "to",
  tokens: readonly string[]
): DateBody | null => {
  const date = parseCanonicalPoint(tokens);
  if (!date) {
    return null;
  }
  return kind === "to" ? { kind: "period", to: date } : { date, kind };
};

const parseQualified = (tokens: readonly string[]): DateBody | null => {
  const qualifier = KEYWORD_QUALIFIERS.get(tokens[0] ?? "");
  const date = parseCanonicalPoint(tokens.slice(qualifier ? 1 : 0));
  return date && { date, kind: "point", qualifier: qualifier ?? "EXACT" };
};

const BODY_PARSERS: Record<
  string,
  (tokens: readonly string[]) => DateBody | null
> = {
  AFT: (tokens) => parseBounded("after", tokens),
  BEF: (tokens) => parseBounded("before", tokens),
  BET: parseBetween,
  FROM: parsePeriodFrom,
  TO: (tokens) => parseBounded("to", tokens),
};

/** Strict parser for a canonical body (no phrase, no text). */
export const parseCanonicalBody = (body: string): DateBody | null => {
  if (body === EMPTY_PERIOD) {
    return { kind: "period" };
  }
  const tokens = body.split(" ");
  const parser = BODY_PARSERS[tokens[0] ?? ""];
  return parser ? parser(tokens.slice(1)) : parseQualified(tokens);
};

/**
 * Reads a stored canonical string. A value that is not canonical is kept as
 * a text-only date rather than rejected.
 */
export const fromCanonical = (value: string): HistoricalDate => {
  const fallback: HistoricalDate = { kind: "text", text: value };
  if (value.startsWith("(") && value.endsWith(")")) {
    return { kind: "text", text: value.slice(1, -1) };
  }
  const open = value.indexOf("(");
  if (open === -1) {
    return parseCanonicalBody(value) ?? fallback;
  }
  if (value.charAt(open - 1) !== " " || !value.endsWith(")")) {
    return fallback;
  }
  const body = parseCanonicalBody(value.slice(0, open - 1));
  return body ? { ...body, phrase: value.slice(open + 1, -1) } : fallback;
};
