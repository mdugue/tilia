import { yearOf } from "../dates";
import { fromCanonical } from "../dates/canonical";
import { livingStatusOf } from "../snapshot/living";
import type { LifeEvent, TreeSnapshot } from "../snapshot/types";

/** The year of a dated event that happened; null otherwise. */
export const yearOfEvent = (event: LifeEvent | undefined): number | null =>
  event?.dateValue && !event.isNegated
    ? yearOf(fromCanonical(event.dateValue))
    : null;

/** Alive on `today`: known to be, or presumed from the dates around them. */
export const isAlive = (
  snapshot: TreeSnapshot,
  personId: string,
  today: number
): boolean => {
  const status = livingStatusOf(snapshot, personId, today);
  return status === "living" || status === "presumed-living";
};
