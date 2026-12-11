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

/** The year of an event's date, as `yearOf`; `null` without a date. */
export const yearOfEvent = (event: LifeEvent | undefined): number | null =>
  event?.dateValue ? yearOf(fromCanonical(event.dateValue)) : null;

const dateOf = (event: LifeEvent | undefined): HistoricalDate | null =>
  event?.dateValue ? fromCanonical(event.dateValue) : null;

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
  const birth = dateOf(birthOf(snapshot, personId));
  const death = dateOf(deathOf(snapshot, personId));
  const born = formatYears(birth, locale);
  const died = formatYears(death, locale);
  if (born && died) {
    // Only a century is said once; a year stays "1900–1900".
    const oneCentury = born === died && isWideDate(birth);
    return oneCentury ? born : `${born}–${died}`;
  }
  if (born) {
    return `* ${born}`;
  }
  return died ? `† ${died}` : "";
};
