/**
 * Reads a date as genealogists write it, in German or English ("um 1702",
 * "vor 3. Mai 1768", "between 1740 and 1742"), and says how GEDCOM writes
 * it and which days Urahn sorts it into. The days follow the app
 * (`packages/core/src/dates/sort.ts`): "um 1702" covers the year 1702,
 * "vor" and "nach" reach 25 years to their open side.
 */

export interface DayOf {
  day?: number;
  month?: number;
  year: number;
}

export type FuzzyKind =
  | "exact"
  | "about"
  | "calculated"
  | "estimated"
  | "before"
  | "after"
  | "between"
  | "period";

export interface FuzzyDate {
  from: DayOf;
  kind: FuzzyKind;
  to?: DayOf;
}

/** A day as a count, so that two days can be compared: year, month, day. */
export interface SortRange {
  /** First and last day, as proleptic Gregorian calendar days. */
  max: DayOf;
  min: DayOf;
}

const MONTHS: readonly (readonly string[])[] = [
  ["januar", "jan", "january", "jänner"],
  ["februar", "feb", "february"],
  ["märz", "mär", "maerz", "march", "mar"],
  ["april", "apr"],
  ["mai", "may"],
  ["juni", "jun", "june"],
  ["juli", "jul", "july"],
  ["august", "aug"],
  ["september", "sep", "sept"],
  ["oktober", "okt", "october", "oct"],
  ["november", "nov"],
  ["dezember", "dez", "december", "dec"],
];

const monthOf = (word: string): number | undefined => {
  const plain = word.toLowerCase().replaceAll(".", "");
  const index = MONTHS.findIndex((names) => names.includes(plain));
  return index === -1 ? undefined : index + 1;
};

const daysIn = (year: number, month: number): number =>
  new Date(Date.UTC(year, month, 0)).getUTCDate();

const NUMERIC = /^(?<day>\d{1,2})\.(?<month>\d{1,2})\.(?<year>\d{3,4})$/u;
const WORDS =
  /^(?:(?<day>\d{1,2})\.?\s+)?(?<month>[\p{L}.]+)\s+(?<year>\d{3,4})$/u;
const YEAR = /^\d{3,4}$/u;

/** One day, month or year as written, or null. */
export const parseDay = (input: string): DayOf | null => {
  const text = input.trim();
  if (YEAR.test(text)) {
    return { year: Number(text) };
  }
  const numeric = NUMERIC.exec(text)?.groups;
  const words = numeric ? undefined : WORDS.exec(text)?.groups;
  const month = numeric
    ? Number(numeric.month)
    : words?.month && monthOf(words.month);
  const parts = numeric ?? words;
  if (!(parts?.year && month)) {
    return null;
  }
  const year = Number(parts.year);
  if (month < 1 || month > 12) {
    return null;
  }
  if (!parts.day) {
    return { month, year };
  }
  const day = Number(parts.day);
  return day >= 1 && day <= daysIn(year, month) ? { day, month, year } : null;
};

const PREFIXES: readonly (readonly [FuzzyKind, readonly string[]])[] = [
  [
    "about",
    ["um", "ca.", "ca", "circa", "etwa", "about", "abt", "c.", "approx."],
  ],
  ["calculated", ["errechnet", "berechnet", "calculated", "cal"]],
  ["estimated", ["geschätzt", "geschaetzt", "estimated", "est"]],
  ["before", ["vor", "before", "bef"]],
  ["after", ["nach", "after", "aft"]],
];

const RANGE =
  /^(?<word>zwischen|between|bet|von|from)\s+(?<from>.+?)\s+(?<joint>und|and|bis|to)\s+(?<to>.+)$/iu;

/** A date as genealogists write it, or null when it cannot be read. */
export const parseFuzzy = (input: string): FuzzyDate | null => {
  const text = input.trim().replaceAll(/\s+/gu, " ");
  const range = RANGE.exec(text)?.groups;
  if (range?.from && range.to && range.word) {
    const from = parseDay(range.from);
    const to = parseDay(range.to);
    const isPeriod = ["von", "from"].includes(range.word.toLowerCase());
    return from && to
      ? { from, kind: isPeriod ? "period" : "between", to }
      : null;
  }
  const lower = text.toLowerCase();
  for (const [kind, words] of PREFIXES) {
    for (const word of words) {
      if (lower.startsWith(`${word} `)) {
        const from = parseDay(text.slice(word.length + 1));
        return from ? { from, kind } : null;
      }
    }
  }
  const from = parseDay(text);
  return from ? { from, kind: "exact" } : null;
};

const GEDCOM_MONTHS = [
  "JAN",
  "FEB",
  "MAR",
  "APR",
  "MAY",
  "JUN",
  "JUL",
  "AUG",
  "SEP",
  "OCT",
  "NOV",
  "DEC",
];

const gedcomDay = ({ day, month, year }: DayOf): string =>
  [day, month ? GEDCOM_MONTHS[month - 1] : undefined, year]
    .filter((part) => part !== undefined)
    .join(" ");

const GEDCOM_WORDS: Readonly<Record<FuzzyKind, string>> = {
  about: "ABT ",
  after: "AFT ",
  before: "BEF ",
  between: "BET ",
  calculated: "CAL ",
  estimated: "EST ",
  exact: "",
  period: "FROM ",
};

/** The date as a GEDCOM file writes it: "ABT 1702", "BET 1740 AND 1742". */
export const gedcomDate = (date: FuzzyDate): string => {
  const start = `${GEDCOM_WORDS[date.kind]}${gedcomDay(date.from)}`;
  if (!date.to) {
    return start;
  }
  return `${start} ${date.kind === "period" ? "TO" : "AND"} ${gedcomDay(date.to)}`;
};

/** Days counted from 1 January 1970 in the Gregorian calendar; enough to compare and to step. */
const toCount = ({ day = 1, month = 1, year }: DayOf): number =>
  Date.UTC(year, month - 1, day) / 86_400_000;

const fromCount = (count: number): DayOf => {
  const date = new Date(count * 86_400_000);
  return {
    day: date.getUTCDate(),
    month: date.getUTCMonth() + 1,
    year: date.getUTCFullYear(),
  };
};

const firstDay = (day: DayOf): number => toCount(day);
const lastDay = ({ day, month, year }: DayOf): number => {
  if (day) {
    return toCount({ day, month, year });
  }
  if (month) {
    return toCount({ day: daysIn(year, month), month, year });
  }
  return toCount({ day: 31, month: 12, year });
};

/** 25 Julian years, as the app takes for the open side of "vor" and "nach". */
const OPEN_DAYS = 9131;

/** The first and last day Urahn sorts a date into. */
export const sortRange = (date: FuzzyDate): SortRange => {
  const { from, kind, to } = date;
  if (kind === "before") {
    const end = firstDay(from) - 1;
    return { max: fromCount(end), min: fromCount(firstDay(from) - OPEN_DAYS) };
  }
  if (kind === "after") {
    const start = lastDay(from) + 1;
    return { max: fromCount(lastDay(from) + OPEN_DAYS), min: fromCount(start) };
  }
  const end = to ?? from;
  const min = Math.min(firstDay(from), firstDay(end));
  const max = Math.max(lastDay(from), lastDay(end));
  return { max: fromCount(max), min: fromCount(min) };
};

/** The year with its fraction, for a point on a time line. */
export const yearPoint = (day: DayOf, end = false): number => {
  const start = toCount({ day: 1, month: 1, year: day.year });
  const next = toCount({ day: 1, month: 1, year: day.year + 1 });
  const at = toCount(day) + (end ? 1 : 0);
  return day.year + (at - start) / (next - start);
};
