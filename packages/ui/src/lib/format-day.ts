import type { Locale } from "@urahn/core";

/** English puts the day first, like the historical dates beside it. */
const TAGS: Record<Locale, string> = {
  de: "de",
  en: "en-GB",
  es: "es",
  fr: "fr",
  pt: "pt-BR",
};

/** A leap year, so that 29 February can be named too. */
const ANY_YEAR = 2000;

/** A day without its year: "12. Dezember", or short, "12. Dez.". */
export const formatDayOfYear = (
  { day, month }: { day: number; month: number },
  locale: Locale,
  length: "long" | "short"
): string =>
  new Intl.DateTimeFormat(locale, {
    day: "numeric",
    month: length,
    timeZone: "UTC",
  }).format(Date.UTC(ANY_YEAR, month - 1, day));

/** A day of our own time, e.g. when a file was imported: "1 Dec 2026". */
export const formatDay = (at: number | string | Date, locale: Locale): string =>
  new Intl.DateTimeFormat(TAGS[locale], { dateStyle: "medium" }).format(
    new Date(at)
  );
