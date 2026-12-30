import { toRoman } from "./roman";
import { WIDE_DATE_YEARS, yearSpanOf } from "./sort";
import type { DateLocale, HistoricalDate } from "./types";

const ERAS: Record<DateLocale, { before: string; after: string }> = {
  de: { after: "n. Chr.", before: "v. Chr." },
  en: { after: "AD", before: "BC" },
  es: { after: "d. C.", before: "a. C." },
  fr: { after: "apr. J.-C.", before: "av. J.-C." },
  pt: { after: "d.C.", before: "a.C." },
};

/** Below it a number alone does not read as a year. */
const FIRST_PLAIN_YEAR = 100;

/**
 * The era a year is written with: always before Christ, and in the first
 * century after, where "May 5" would be a day. "" for every other year.
 */
export const eraOf = (year: number, locale: DateLocale): string => {
  if (year < 0) {
    return ERAS[locale].before;
  }
  return year > 0 && year < FIRST_PLAIN_YEAR ? ERAS[locale].after : "";
};

/** One year as `yearOf` counts it: "1743", "44 v. Chr." for -44. */
export const formatYear = (year: number, locale: DateLocale): string =>
  [String(Math.abs(year)), eraOf(year, locale)].join(" ").trimEnd();

/**
 * Two written years as one span, the era they share said once:
 * "1743–1810", "44–10 v. Chr.", "63 v. Chr.–14 n. Chr.".
 */
export const joinYears = (
  from: string,
  to: string,
  locale: DateLocale,
  joint = "–"
): string => {
  const shared = Object.values(ERAS[locale]).find(
    (era) => from.endsWith(era) && to.endsWith(era)
  );
  const start = shared ? from.slice(0, -shared.length).trimEnd() : from;
  return `${start}${joint}${to}`;
};

/** From one year to another; one year alone where both are the same. */
export const formatYearRange = (
  from: number,
  to: number,
  locale: DateLocale
): string =>
  from === to
    ? formatYear(from, locale)
    : joinYears(formatYear(from, locale), formatYear(to, locale), locale);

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

const YEARS_PER_CENTURY = 100;
const SHORT_YEAR_DIGITS = 2;

/** The 1800s are the 19th century, as people count them. */
export const centuryOf = (year: number): number =>
  Math.floor(year / YEARS_PER_CENTURY) + 1;

/**
 * The years a date leaves open, as people write them: "1884" for one year,
 * "1883/85" for "between 1883 and 1885", "1899/1901" across a century,
 * "45/44 v. Chr.".
 */
export const formatYearSpan = (
  from: number,
  to: number,
  locale: DateLocale
): string => {
  const start = formatYear(from, locale);
  if (from === to) {
    return start;
  }
  const isShortened =
    from >= FIRST_PLAIN_YEAR && centuryOf(from) === centuryOf(to);
  const last = isShortened
    ? String(to % YEARS_PER_CENTURY).padStart(SHORT_YEAR_DIGITS, "0")
    : formatYear(to, locale);
  return joinYears(start, last, locale, "/");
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
    return formatYearSpan(span.from, span.to, locale);
  }
  if (span.from <= 0) {
    return formatYearRange(span.from, span.to, locale);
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
