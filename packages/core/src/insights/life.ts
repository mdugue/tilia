import { ageBetween, isOpenAfter, isOpenBefore, yearOf } from "../dates";
import type { HistoricalDate } from "../dates";
import { fromCanonical } from "../dates/canonical";
import { livingStatusOf } from "../snapshot/living";
import { birthOf } from "../snapshot/selectors";
import type { LifeEvent, TreeSnapshot } from "../snapshot/types";

const dateOfEvent = (event: LifeEvent | undefined): HistoricalDate | null =>
  event?.dateValue ? fromCanonical(event.dateValue) : null;

/**
 * The year of a dated event; null otherwise, and for a date that names no
 * year ("between 1800 and 1899", `isWideDate`).
 */
export const yearOfEvent = (event: LifeEvent | undefined): number | null =>
  yearOf(dateOfEvent(event));

const isOpen = (date: HistoricalDate): boolean =>
  isOpenBefore(date) || isOpenAfter(date);

/**
 * Completed years from a birth to a death or a day, as the person's page
 * counts them; null where one is not known, the birth comes later, or a date
 * is open ("after 1900" says no age a figure could count).
 */
export const ageOn = (
  birth: LifeEvent | undefined,
  end: LifeEvent | HistoricalDate | undefined
): number | null => {
  const from = dateOfEvent(birth);
  const to = end && "kind" in end ? end : dateOfEvent(end);
  if (!(from && to) || isOpen(from) || isOpen(to)) {
    return null;
  }
  return ageBetween(from, to)?.years ?? null;
};

/** Alive on `today`: known to be, or presumed from the dates around them. */
export const isAlive = (
  snapshot: TreeSnapshot,
  personId: string,
  today: number
): boolean => {
  const status = livingStatusOf(snapshot, personId, today);
  return status === "living" || status === "presumed-living";
};

/** The years of birth of these persons that are known. */
export const birthYears = (
  snapshot: TreeSnapshot,
  personIds: Iterable<string>
): number[] => {
  const years: number[] = [];
  for (const personId of personIds) {
    const year = yearOfEvent(birthOf(snapshot, personId));
    if (year !== null) {
      years.push(year);
    }
  }
  return years;
};
