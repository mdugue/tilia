import {
  birthOf,
  deathOf,
  formatYears,
  fromCanonical,
  isWideDate,
  yearOf,
  yearSpanOf,
} from "@urahn/core";
import type {
  HistoricalDate,
  LifeEvent,
  Locale,
  TreeSnapshot,
} from "@urahn/core";

const dateOf = (event: LifeEvent | undefined): HistoricalDate | null =>
  event?.dateValue ? fromCanonical(event.dateValue) : null;

/** The year of an event's date, as `yearOf`; `null` without a date. */
export const yearOfEvent = (event: LifeEvent | undefined): number | null =>
  yearOf(dateOf(event));

/** The event's date names one day, month or year, without "about" or "before". */
export const isExactEvent = (event: LifeEvent | undefined): boolean => {
  const date = dateOf(event);
  return date?.kind === "point" && date.qualifier === "EXACT";
};

/** The years something covers; `null` where nothing in it has a date. */
export type Years = { from: number; to: number } | null;

/** The years two things cover together. */
export const widenYears = (years: Years, more: Years): Years =>
  years && more
    ? {
        from: Math.min(years.from, more.from),
        to: Math.max(years.to, more.to),
      }
    : (years ?? more);

/** "1743–1810", "1743" for a single year, or "". */
export const yearsText = (years: Years): string => {
  if (!years) {
    return "";
  }
  const { from, to } = years;
  return from === to ? String(from) : `${from}–${to}`;
};

/** The years a stored date may fall in, see `yearsOfEvent`. */
export const yearsOfDate = (value: string | null | undefined): Years => {
  const date = value ? fromCanonical(value) : null;
  const year = yearOf(date);
  return year === null ? yearSpanOf(date) : { from: year, to: year };
};

/**
 * The years an event may fall in: the year its date names (the middle of a
 * narrow "between"), else the years a wide date leaves open ("between 1800
 * and 1899"); `null` without a date.
 */
export const yearsOfEvent = (event: LifeEvent | undefined): Years =>
  yearsOfDate(event?.dateValue);

/**
 * The year a register's year filter finds an event by: its year, and for a
 * date that names none ("between 1800 and 1899") the middle of the years it
 * leaves open, so the century filter still finds it. Never shown.
 */
export const filterYearOfEvent = (
  event: LifeEvent | undefined
): number | null => {
  const date = dateOf(event);
  const span = yearSpanOf(date);
  return yearOf(date) ?? (span ? Math.floor((span.from + span.to) / 2) : null);
};

/** The date of what happened: none for a "NO DEAT", which says it did not. */
const datePassed = (event: LifeEvent | undefined): HistoricalDate | null =>
  event?.isNegated ? null : dateOf(event);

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
  const birth = datePassed(birthOf(snapshot, personId));
  const death = datePassed(deathOf(snapshot, personId));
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
