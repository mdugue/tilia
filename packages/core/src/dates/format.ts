import { dualYearSuffix } from "./dual-year";
import {
  CIVIL_NAMES_DE,
  CIVIL_NAMES_EN,
  CIVIL_NAMES_ES,
  CIVIL_NAMES_FR,
  CIVIL_NAMES_PT,
  CIVIL_SHORT_NAMES_EN,
  CIVIL_SHORT_NAMES_ES,
  CIVIL_SHORT_NAMES_FR,
  CIVIL_SHORT_NAMES_PT,
  FRENCH_NAMES,
  foldText,
  HEBREW_NAMES,
} from "./months";
import { toRoman } from "./roman";
import { WIDE_DATE_YEARS, yearSpanOf } from "./sort";
import type {
  Calendar,
  DateLocale,
  DatePoint,
  DateQualifier,
  HistoricalDate,
} from "./types";

type Style = "long" | "short";
type DateBody = Exclude<HistoricalDate, { kind: "text" }>;

/** A formatted date point and whether it names a day. */
interface Part {
  text: string;
  hasDay: boolean;
}

type Phrase = (part: Part) => string;

interface Wording {
  qualifiers: Record<DateQualifier, Phrase>;
  before: Phrase;
  after: Phrase;
  between: (from: Part, to: Part) => string;
  period: (from: Part, to: Part) => string;
  since: Phrase;
  until: Phrase;
  bce: string;
  calendars: Record<Calendar, string>;
}

const PAD_LENGTH = 2;

/** A fixed word in front of the date, whatever its precision. */
const lead =
  (word: string): Phrase =>
  ({ text }) =>
    `${word}${text}`;

/**
 * Spanish and French put an article before a date with a day ("antes del
 * 12 de marzo", "avant le 12 mars") and none before a month or a year.
 */
const leadByDay =
  (withDay: string, withoutDay: string): Phrase =>
  ({ text, hasDay }) =>
    `${hasDay ? withDay : withoutDay}${text}`;

const plainText: Phrase = ({ text }) => text;

const LONG_DE: Wording = {
  after: lead("nach "),
  bce: "v. Chr.",
  before: lead("vor "),
  between: (from, to) => `zwischen ${from.text} und ${to.text}`,
  calendars: {
    FRENCH_REPUBLICAN: "(franz. Rep.)",
    GREGORIAN: "",
    HEBREW: "(hebr.)",
    JULIAN: "(jul.)",
  },
  period: (from, to) => `von ${from.text} bis ${to.text}`,
  qualifiers: {
    ABOUT: lead("um "),
    CALCULATED: lead("errechnet "),
    ESTIMATED: lead("geschätzt "),
    EXACT: plainText,
  },
  since: lead("ab "),
  until: lead("bis "),
};

const LONG_EN: Wording = {
  after: lead("after "),
  bce: "BC",
  before: lead("before "),
  between: (from, to) => `between ${from.text} and ${to.text}`,
  calendars: {
    FRENCH_REPUBLICAN: "(French Rep.)",
    GREGORIAN: "",
    HEBREW: "(Hebrew)",
    JULIAN: "(Julian)",
  },
  period: (from, to) => `from ${from.text} to ${to.text}`,
  qualifiers: {
    ABOUT: lead("about "),
    CALCULATED: lead("calculated "),
    ESTIMATED: lead("estimated "),
    EXACT: plainText,
  },
  since: lead("from "),
  until: lead("until "),
};

const spanishDay = leadByDay("el ", "");

const LONG_ES: Wording = {
  after: leadByDay("después del ", "después de "),
  bce: "a. C.",
  before: leadByDay("antes del ", "antes de "),
  between: (from, to) => `entre ${spanishDay(from)} y ${spanishDay(to)}`,
  calendars: {
    FRENCH_REPUBLICAN: "(rep. fr.)",
    GREGORIAN: "",
    HEBREW: "(hebr.)",
    JULIAN: "(jul.)",
  },
  period: (from, to) =>
    `${leadByDay("del ", "de ")(from)} ${leadByDay("al ", "a ")(to)}`,
  qualifiers: {
    ABOUT: leadByDay("hacia el ", "hacia "),
    CALCULATED: lead("calculado "),
    ESTIMATED: lead("estimado "),
    EXACT: plainText,
  },
  since: leadByDay("desde el ", "desde "),
  until: leadByDay("hasta el ", "hasta "),
};

const STARTS_WITH_VOWEL = /^[aeiouy]/u;

/** "de 1800", "d’avril 1743", "du 12 mars 1743". */
const frenchFrom: Phrase = ({ text, hasDay }) => {
  if (hasDay) {
    return `du ${text}`;
  }
  return STARTS_WITH_VOWEL.test(foldText(text)) ? `d’${text}` : `de ${text}`;
};

const frenchDay = leadByDay("le ", "");

const LONG_FR: Wording = {
  after: leadByDay("après le ", "après "),
  bce: "av. J.-C.",
  before: leadByDay("avant le ", "avant "),
  between: (from, to) => `entre ${frenchDay(from)} et ${frenchDay(to)}`,
  calendars: {
    FRENCH_REPUBLICAN: "(rép. fr.)",
    GREGORIAN: "",
    HEBREW: "(hébr.)",
    JULIAN: "(jul.)",
  },
  period: (from, to) => `${frenchFrom(from)} ${leadByDay("au ", "à ")(to)}`,
  qualifiers: {
    ABOUT: leadByDay("vers le ", "vers "),
    CALCULATED: lead("calculé "),
    ESTIMATED: lead("estimé "),
    EXACT: plainText,
  },
  since: leadByDay("depuis le ", "depuis "),
  until: leadByDay("jusqu’au ", "jusqu’en "),
};

const LONG_PT: Wording = {
  after: lead("depois de "),
  bce: "a.C.",
  before: lead("antes de "),
  between: (from, to) => `entre ${from.text} e ${to.text}`,
  calendars: {
    FRENCH_REPUBLICAN: "(rep. fr.)",
    GREGORIAN: "",
    HEBREW: "(hebr.)",
    JULIAN: "(jul.)",
  },
  period: (from, to) => `de ${from.text} a ${to.text}`,
  qualifiers: {
    ABOUT: lead("cerca de "),
    CALCULATED: lead("calculado "),
    ESTIMATED: lead("estimado "),
    EXACT: plainText,
  },
  since: lead("desde "),
  until: lead("até "),
};

/** Table style: symbols instead of words, abbreviated qualifiers. */
const short = (
  long: Wording,
  calculated: string,
  estimated: string
): Wording => ({
  ...long,
  after: lead(">"),
  before: lead("<"),
  between: (from, to) => `${from.text}–${to.text}`,
  qualifiers: {
    ABOUT: lead("~"),
    CALCULATED: lead(calculated),
    ESTIMATED: lead(estimated),
    EXACT: plainText,
  },
});

const WORDINGS: Record<DateLocale, Record<Style, Wording>> = {
  de: { long: LONG_DE, short: short(LONG_DE, "err. ", "gesch. ") },
  en: { long: LONG_EN, short: short(LONG_EN, "calc. ", "est. ") },
  es: { long: LONG_ES, short: short(LONG_ES, "calc. ", "est. ") },
  fr: { long: LONG_FR, short: short(LONG_FR, "calc. ", "est. ") },
  pt: { long: LONG_PT, short: short(LONG_PT, "calc. ", "est. ") },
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

/** Civil month names per locale; German tables use numbers instead. */
const CIVIL_NAMES: Record<DateLocale, Record<Style, readonly string[]>> = {
  de: { long: CIVIL_NAMES_DE, short: CIVIL_NAMES_DE },
  en: { long: CIVIL_NAMES_EN, short: CIVIL_SHORT_NAMES_EN },
  es: { long: CIVIL_NAMES_ES, short: CIVIL_SHORT_NAMES_ES },
  fr: { long: CIVIL_NAMES_FR, short: CIVIL_SHORT_NAMES_FR },
  pt: { long: CIVIL_NAMES_PT, short: CIVIL_SHORT_NAMES_PT },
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
  return CIVIL_NAMES[locale][style];
};

const isCivil = (calendar: Calendar): boolean =>
  calendar === "GREGORIAN" || calendar === "JULIAN";

interface NamedParts {
  /** `undefined` for a month without a day. */
  day: number | undefined;
  name: string;
  year: string;
  /** Long style of a civil date: the only one that takes "de" in between. */
  spelledOut: boolean;
}

const joinWithDe = ({ day, name, year, spelledOut }: NamedParts): string => {
  const glue = spelledOut ? " de " : " ";
  return day === undefined
    ? `${name}${glue}${year}`
    : `${day}${glue}${name}${glue}${year}`;
};

/** How a locale strings day, month name and year together. */
const NAMED: Record<DateLocale, (parts: NamedParts) => string> = {
  de: ({ day, name, year }) =>
    day === undefined ? `${name} ${year}` : `${day}. ${name} ${year}`,
  en: ({ day, name, year }) =>
    day === undefined ? `${name} ${year}` : `${day} ${name} ${year}`,
  es: joinWithDe,
  fr: ({ day, name, year }) => {
    if (day === undefined) {
      return `${name} ${year}`;
    }
    return `${day === 1 ? "1er" : day} ${name} ${year}`;
  },
  pt: joinWithDe,
};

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
  const civil = isCivil(point.calendar);
  if (locale === "de" && style === "short" && civil) {
    const monthYear = `${pad(month)}.${year}`;
    return day === undefined ? monthYear : `${pad(day)}.${monthYear}`;
  }
  return NAMED[locale]({
    day,
    name,
    spelledOut: style === "long" && civil,
    year,
  });
};

const formatPoint = (
  point: DatePoint,
  locale: DateLocale,
  style: Style
): Part => {
  const wording = WORDINGS[locale][style];
  const { calendar } = point;
  const monthNamesCalendar =
    point.month !== undefined &&
    monthNames(calendar, locale, style)[point.month - 1] !== undefined;
  // French and Hebrew month names already identify their calendar.
  const needsMarker = calendar === "JULIAN" || !monthNamesCalendar;
  const text = [
    formatDayMonthYear(point, locale, style),
    point.bce ? wording.bce : "",
    needsMarker ? wording.calendars[calendar] : "",
  ]
    .filter((part) => part !== "")
    .join(" ");
  return { hasDay: monthNamesCalendar && point.day !== undefined, text };
};

const formatPeriod = (
  from: Part | undefined,
  to: Part | undefined,
  wording: Wording
): string => {
  if (from !== undefined && to !== undefined) {
    return wording.period(from, to);
  }
  if (from !== undefined) {
    return wording.since(from);
  }
  return to === undefined ? "" : wording.until(to);
};

const formatBody = (
  date: DateBody,
  locale: DateLocale,
  style: Style
): string => {
  const wording = WORDINGS[locale][style];
  const point = (value: DatePoint): Part => formatPoint(value, locale, style);
  if (date.kind === "point") {
    return wording.qualifiers[date.qualifier](point(date.date));
  }
  if (date.kind === "before") {
    return wording.before(point(date.date));
  }
  if (date.kind === "after") {
    return wording.after(point(date.date));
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
 * 1743", "hacia el 12 de marzo de 1743", "vers le 12 mars 1743", "cerca de
 * 12 de março de 1743"; short style: "~12.03.1743", "~12 Mar 1743",
 * "<1810", "1800–1810". Whatever it returns, `parseDate` reads back in
 * every locale (a text-only date is returned as its plain text).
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

/** "19th", "21st", "22nd", "11th". */
const englishOrdinal = (value: number): string => {
  const lastTwo = value % 100;
  const last = value % 10;
  if (lastTwo >= 11 && lastTwo <= 13) {
    return `${value}th`;
  }
  const suffix = ["th", "st", "nd", "rd"][last] ?? "th";
  return `${value}${suffix}`;
};

/**
 * How each language writes a century in a lifespan, in the words of the
 * register's century filter (`registers:filters.years.century`): one
 * century's number, and the word around one or two of them ("18./19. Jh.").
 */
const CENTURY_WORDS: Record<
  DateLocale,
  { number: (century: number) => string; around: (numbers: string) => string }
> = {
  de: { around: (numbers) => `${numbers} Jh.`, number: (n) => `${n}.` },
  en: { around: (numbers) => `${numbers} c.`, number: englishOrdinal },
  es: { around: (numbers) => `s.\u00A0${numbers}`, number: toRoman },
  fr: {
    around: (numbers) => `${numbers}\u00A0s.`,
    number: (n) => (n === 1 ? "Ier" : `${toRoman(n)}e`),
  },
  pt: { around: (numbers) => `séc.\u00A0${numbers}`, number: toRoman },
};

/** The 1800s are the 19th century, as people count them. */
export const centuryOf = (year: number): number => Math.floor(year / 100) + 1;

const YEARS_PER_CENTURY = 100;
const SHORT_YEAR_DIGITS = 2;

/**
 * The years a date leaves open, as people write them: "1884" for one year,
 * "1883/85" for "between 1883 and 1885", "1899/1901" across a century.
 */
export const formatYearSpan = (from: number, to: number): string => {
  if (from === to) {
    return String(from);
  }
  const sameCentury =
    from > 0 &&
    Math.floor(from / YEARS_PER_CENTURY) === Math.floor(to / YEARS_PER_CENTURY);
  const last = sameCentury
    ? String(to % YEARS_PER_CENTURY).padStart(SHORT_YEAR_DIGITS, "0")
    : String(to);
  return `${from}/${last}`;
};

/**
 * The years of a date for a lifespan or a timeline: "1743", "1883/85" for a
 * date that leaves a few years open, or the century
 * ("19. Jh.") of a date that leaves more than `WIDE_DATE_YEARS` open, so
 * no year is shown that the date does not name. "" without a date.
 */
export const formatYears = (
  date: HistoricalDate | null | undefined,
  locale: DateLocale
): string => {
  const span = yearSpanOf(date);
  if (span === null) {
    return "";
  }
  if (span.to - span.from <= WIDE_DATE_YEARS) {
    return formatYearSpan(span.from, span.to);
  }
  if (span.from <= 0) {
    return `${span.from}–${span.to}`;
  }
  const words = CENTURY_WORDS[locale];
  const [first, last] = [centuryOf(span.from), centuryOf(span.to)];
  if (first === last) {
    return words.around(words.number(first));
  }
  // "18./19. Jh." for two that meet, "17.–19. Jh." when one lies between.
  const joint = last === first + 1 ? "/" : "–";
  return words.around(`${words.number(first)}${joint}${words.number(last)}`);
};
