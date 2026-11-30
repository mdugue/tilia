import { dualYearSuffix } from "./dual-year";
import {
  CIVIL_NAMES_DE,
  CIVIL_NAMES_EN,
  CIVIL_SHORT_NAMES_EN,
  FRENCH_NAMES,
  HEBREW_NAMES,
} from "./months";
import { toRoman } from "./roman";
import type {
  Calendar,
  DateLocale,
  DatePoint,
  DateQualifier,
  HistoricalDate,
} from "./types";

type Style = "long" | "short";
type DateBody = Exclude<HistoricalDate, { kind: "text" }>;

interface Wording {
  qualifiers: Record<DateQualifier, string>;
  before: string;
  after: string;
  between: (from: string, to: string) => string;
  from: string;
  to: string;
  since: string;
  until: string;
  bce: string;
  calendars: Record<Calendar, string>;
}

const PAD_LENGTH = 2;

const CALENDARS_DE: Record<Calendar, string> = {
  FRENCH_REPUBLICAN: "(franz. Rep.)",
  GREGORIAN: "",
  HEBREW: "(hebr.)",
  JULIAN: "(jul.)",
};

const CALENDARS_EN: Record<Calendar, string> = {
  FRENCH_REPUBLICAN: "(French Rep.)",
  GREGORIAN: "",
  HEBREW: "(Hebrew)",
  JULIAN: "(Julian)",
};

const LONG_DE: Wording = {
  after: "nach ",
  bce: "v. Chr.",
  before: "vor ",
  between: (from, to) => `zwischen ${from} und ${to}`,
  calendars: CALENDARS_DE,
  from: "von ",
  qualifiers: {
    ABOUT: "um ",
    CALCULATED: "errechnet ",
    ESTIMATED: "geschätzt ",
    EXACT: "",
  },
  since: "ab ",
  to: " bis ",
  until: "bis ",
};

const LONG_EN: Wording = {
  after: "after ",
  bce: "BC",
  before: "before ",
  between: (from, to) => `between ${from} and ${to}`,
  calendars: CALENDARS_EN,
  from: "from ",
  qualifiers: {
    ABOUT: "about ",
    CALCULATED: "calculated ",
    ESTIMATED: "estimated ",
    EXACT: "",
  },
  since: "from ",
  to: " to ",
  until: "until ",
};

const WORDINGS: Record<DateLocale, Record<Style, Wording>> = {
  de: {
    long: LONG_DE,
    short: {
      ...LONG_DE,
      after: ">",
      before: "<",
      between: (from, to) => `${from}–${to}`,
      qualifiers: {
        ABOUT: "~",
        CALCULATED: "err. ",
        ESTIMATED: "gesch. ",
        EXACT: "",
      },
    },
  },
  en: {
    long: LONG_EN,
    short: {
      ...LONG_EN,
      after: ">",
      before: "<",
      between: (from, to) => `${from}–${to}`,
      qualifiers: {
        ABOUT: "~",
        CALCULATED: "calc. ",
        ESTIMATED: "est. ",
        EXACT: "",
      },
    },
  },
};

const pad = (value: number): string => String(value).padStart(PAD_LENGTH, "0");

const formatYear = (point: DatePoint): string => {
  if (point.dualYear !== undefined) {
    return `${point.year}/${dualYearSuffix(point.year, point.dualYear)}`;
  }
  return point.calendar === "FRENCH_REPUBLICAN"
    ? toRoman(point.year)
    : String(point.year);
};

const monthNames = (
  calendar: Calendar,
  locale: DateLocale,
  style: Style
): readonly string[] => {
  if (calendar === "FRENCH_REPUBLICAN") {
    return FRENCH_NAMES;
  }
  if (calendar === "HEBREW") {
    return HEBREW_NAMES;
  }
  if (locale === "de") {
    return CIVIL_NAMES_DE;
  }
  return style === "long" ? CIVIL_NAMES_EN : CIVIL_SHORT_NAMES_EN;
};

const isCivil = (calendar: Calendar): boolean =>
  calendar === "GREGORIAN" || calendar === "JULIAN";

/** Day, month and year, without epoch and calendar marker. */
const formatDayMonthYear = (
  point: DatePoint,
  locale: DateLocale,
  style: Style
): string => {
  const year = formatYear(point);
  const { day, month = 0 } = point;
  const name = monthNames(point.calendar, locale, style)[month - 1];
  if (name === undefined) {
    return year;
  }
  if (locale === "de" && style === "short" && isCivil(point.calendar)) {
    const monthYear = `${pad(month)}.${year}`;
    return day === undefined ? monthYear : `${pad(day)}.${monthYear}`;
  }
  if (day === undefined) {
    return `${name} ${year}`;
  }
  return locale === "de" ? `${day}. ${name} ${year}` : `${day} ${name} ${year}`;
};

const formatPoint = (
  point: DatePoint,
  locale: DateLocale,
  style: Style
): string => {
  const wording = WORDINGS[locale][style];
  const { calendar } = point;
  const monthNamesCalendar =
    point.month !== undefined &&
    monthNames(calendar, locale, style)[point.month - 1] !== undefined;
  // French and Hebrew month names already identify their calendar.
  const needsMarker = calendar === "JULIAN" || !monthNamesCalendar;
  return [
    formatDayMonthYear(point, locale, style),
    point.bce ? wording.bce : "",
    needsMarker ? wording.calendars[calendar] : "",
  ]
    .filter((part) => part !== "")
    .join(" ");
};

const formatPeriod = (
  from: string | undefined,
  to: string | undefined,
  wording: Wording
): string => {
  if (from !== undefined && to !== undefined) {
    return `${wording.from}${from}${wording.to}${to}`;
  }
  if (from !== undefined) {
    return `${wording.since}${from}`;
  }
  return to === undefined ? "" : `${wording.until}${to}`;
};

const formatBody = (
  date: DateBody,
  locale: DateLocale,
  style: Style
): string => {
  const wording = WORDINGS[locale][style];
  const point = (value: DatePoint): string => formatPoint(value, locale, style);
  if (date.kind === "point") {
    return `${wording.qualifiers[date.qualifier]}${point(date.date)}`;
  }
  if (date.kind === "before") {
    return `${wording.before}${point(date.date)}`;
  }
  if (date.kind === "after") {
    return `${wording.after}${point(date.date)}`;
  }
  if (date.kind === "between") {
    return wording.between(point(date.from), point(date.to));
  }
  return formatPeriod(
    date.from && point(date.from),
    date.to && point(date.to),
    wording
  );
};

/**
 * Human-readable date. Long style: "um 12. März 1743", "about 12 March
 * 1743"; short style: "~12.03.1743", "~12 Mar 1743", "<1810",
 * "1800–1810". Whatever it returns, `parseDate` reads back with the same
 * locale (a text-only date is returned as its plain text).
 */
export const formatDate = (
  date: HistoricalDate,
  locale: DateLocale,
  options?: { style?: "long" | "short" }
): string => {
  if (date.kind === "text") {
    return date.text;
  }
  const body = formatBody(date, locale, options?.style ?? "long");
  if (date.phrase === undefined) {
    return body;
  }
  return body === "" ? `(${date.phrase})` : `${body} (${date.phrase})`;
};
