import {
  birthOf,
  deathOf,
  formatYears,
  fromCanonical,
  isWideDate,
  yearOf,
} from "@urahn/core";
import type {
  HistoricalDate,
  LifeEvent,
  Locale,
  TreeSnapshot,
} from "@urahn/core";

/**
 * Proleptic Gregorian year of a date, for a timeline's mark; `null`
 * without a date and for one that names no year ("between 1800 and 1899",
 * `isWideDate`), so no view shows a year the date does not give.
 */
export const yearOfDate = (
  date: HistoricalDate | null | undefined
): number | null => (isWideDate(date) ? null : yearOf(date));

/** The year of an event's date, as `yearOfDate`; `null` without a date. */
export const yearOfEvent = (event: LifeEvent | undefined): number | null =>
  event?.dateValue ? yearOfDate(fromCanonical(event.dateValue)) : null;

const yearsOfEvent = (event: LifeEvent | undefined, locale: Locale): string =>
  event?.dateValue ? formatYears(fromCanonical(event.dateValue), locale) : "";

/**
 * "1743–1810", "* 1743", "† 1810" or "". A date that names only a century
 * gives the century: "19. Jh.–20. Jh.", and "18. Jh." alone for a life
 * that both begins and ends in it.
 */
export const lifespanOf = (
  snapshot: TreeSnapshot,
  personId: string,
  locale: Locale
): string => {
  const born = yearsOfEvent(birthOf(snapshot, personId), locale);
  const died = yearsOfEvent(deathOf(snapshot, personId), locale);
  if (born && died) {
    // Only a century reads the same twice; a year stays "1900–1900".
    const oneCentury = born === died && Number.isNaN(Number(born));
    return oneCentury ? born : `${born}–${died}`;
  }
  if (born) {
    return `* ${born}`;
  }
  return died ? `† ${died}` : "";
};
