import { fromCanonical, sortRange } from "@urahn/core";
import type { HistoricalDate, LifeEvent } from "@urahn/core";

/*
 * The days a date can fall on, for telling whether two dates contradict
 * each other. An open side has none (`null`): "after 1900" does not speak
 * against 1930, though its stored sort days end after a generation.
 */

export const firstDayOf = (date: HistoricalDate | null): number | null => {
  const isOpen =
    date?.kind === "before" || (date?.kind === "period" && !date.from);
  return date && !isOpen ? (sortRange(date)?.min ?? null) : null;
};

export const lastDayOf = (date: HistoricalDate | null): number | null => {
  const isOpen =
    date?.kind === "after" || (date?.kind === "period" && !date.to);
  return date && !isOpen ? (sortRange(date)?.max ?? null) : null;
};

/** When an event took place; `null` for none and for one that did not. */
const dateOf = (event: LifeEvent | undefined): HistoricalDate | null =>
  event?.dateValue && !event.isNegated ? fromCanonical(event.dateValue) : null;

export const earliest = (event: LifeEvent | undefined): number | null =>
  firstDayOf(dateOf(event));

export const latest = (event: LifeEvent | undefined): number | null =>
  lastDayOf(dateOf(event));

/** Surely earlier: both days are known, and in that order. */
export const isBefore = (
  first: number | null,
  second: number | null
): boolean => first !== null && second !== null && first < second;
