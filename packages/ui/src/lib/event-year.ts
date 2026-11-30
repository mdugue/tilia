import { fromCanonical, yearOf } from "@tilia/core";
import type { LifeEvent } from "@tilia/core";

/** Proleptic Gregorian year of an event's date; `null` without a date. */
export const yearOfEvent = (event: LifeEvent | undefined): number | null =>
  event?.dateValue ? yearOf(fromCanonical(event.dateValue)) : null;
