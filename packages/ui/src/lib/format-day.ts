import type { Locale } from "@tilia/core";

/** English puts the day first, like the historical dates beside it. */
const TAGS: Record<Locale, string> = {
  de: "de",
  en: "en-GB",
  es: "es",
  fr: "fr",
  pt: "pt-BR",
};

/** A day of our own time, e.g. when a file was imported: "1 Dec 2026". */
export const formatDay = (at: number | string | Date, locale: Locale): string =>
  new Intl.DateTimeFormat(TAGS[locale], { dateStyle: "medium" }).format(
    new Date(at)
  );
