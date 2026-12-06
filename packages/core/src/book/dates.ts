import { formatDate, fromCanonical } from "../dates";
import type { HistoricalDate } from "../dates";
import type { LifeEvent } from "../snapshot";

/** The languages the narrative is written in; the others read English. */
export type StoryLocale = "de" | "en";

/**
 * A date as it stands inside a sentence: "am 12. März 1851", "im März
 * 1851", "1851", "um 1820"; English "on 12 March 1851", "in March 1851",
 * "in 1851", "about 1820". `null` for no date or a date that is only text.
 */
export const datePhrase = (
  date: HistoricalDate | null,
  locale: StoryLocale
): string | null => {
  if (!date || date.kind === "text") {
    return null;
  }
  const body = formatDate(date, locale);
  if (body === "") {
    return null;
  }
  if (date.kind === "point" && date.qualifier === "EXACT") {
    if (date.date.day !== undefined) {
      return locale === "de" ? `am ${body}` : `on ${body}`;
    }
    if (date.date.month !== undefined) {
      return `${locale === "de" ? "im" : "in"} ${body}`;
    }
    return locale === "de" ? body : `in ${body}`;
  }
  return body;
};

export const eventDate = (
  event: LifeEvent | undefined | null
): HistoricalDate | null => {
  if (!event?.dateValue) {
    return null;
  }
  try {
    return fromCanonical(event.dateValue);
  } catch {
    return null;
  }
};

export const capitalize = (text: string): string =>
  text.charAt(0).toLocaleUpperCase() + text.slice(1);
