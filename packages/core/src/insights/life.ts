import { isWideDate, yearOf } from "../dates";
import { fromCanonical } from "../dates/canonical";
import { livingStatusOf } from "../snapshot/living";
import { birthOf } from "../snapshot/selectors";
import type { LifeEvent, TreeSnapshot } from "../snapshot/types";

/**
 * The year of a dated event that happened; null otherwise, and for a date
 * that names no year ("between 1800 and 1899", `isWideDate`).
 */
export const yearOfEvent = (event: LifeEvent | undefined): number | null => {
  if (!event?.dateValue || event.isNegated) {
    return null;
  }
  const date = fromCanonical(event.dateValue);
  return isWideDate(date) ? null : yearOf(date);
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
