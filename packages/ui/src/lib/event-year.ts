import { birthOf, deathOf, fromCanonical, yearOf } from "@urahn/core";
import type { LifeEvent, TreeSnapshot } from "@urahn/core";

/** Proleptic Gregorian year of an event's date; `null` without a date. */
export const yearOfEvent = (event: LifeEvent | undefined): number | null =>
  event?.dateValue ? yearOf(fromCanonical(event.dateValue)) : null;

/** "1743–1810", "* 1743", "† 1810" or "". */
export const lifespanOf = (
  snapshot: TreeSnapshot,
  personId: string
): string => {
  const born = yearOfEvent(birthOf(snapshot, personId));
  const died = yearOfEvent(deathOf(snapshot, personId));
  if (born !== null && died !== null) {
    return `${born}–${died}`;
  }
  if (born !== null) {
    return `* ${born}`;
  }
  return died === null ? "" : `† ${died}`;
};
