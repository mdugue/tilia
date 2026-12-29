import {
  fromCanonical,
  isOpenAfter,
  isOpenBefore,
  sortRange,
} from "@urahn/core";
import type { HistoricalDate, LifeEvent } from "@urahn/core";

/*
 * The days a date can fall on, for telling whether two dates contradict
 * each other. An open side has none (`null`): "after 1900" does not speak
 * against 1930, though its stored sort days end after a generation.
 */

export const firstDayOf = (date: HistoricalDate | null): number | null =>
  date && !isOpenBefore(date) ? (sortRange(date)?.min ?? null) : null;

export const lastDayOf = (date: HistoricalDate | null): number | null =>
  date && !isOpenAfter(date) ? (sortRange(date)?.max ?? null) : null;

const dateOf = (event: LifeEvent | undefined): HistoricalDate | null =>
  event?.dateValue ? fromCanonical(event.dateValue) : null;

export const earliest = (event: LifeEvent | undefined): number | null =>
  firstDayOf(dateOf(event));

export const latest = (event: LifeEvent | undefined): number | null =>
  lastDayOf(dateOf(event));

/** Surely earlier: both days are known, and in that order. */
export const isBefore = (
  first: number | null,
  second: number | null
): boolean => first !== null && second !== null && first < second;
