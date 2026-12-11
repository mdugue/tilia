import { birthOf } from "@urahn/core";
import type { TreeSnapshot } from "@urahn/core";

import { yearOfEvent } from "../../lib/event-year";

/**
 * How births are put into periods when a poster is coloured by when its
 * persons were born: chosen by the span of the family ("auto"), or by hand.
 */
export const POSTER_PERIODS = ["auto", "100", "50", "25", "10"] as const;
export type PosterPeriod = (typeof POSTER_PERIODS)[number];

/** The lengths of a period, longest first, that "auto" chooses from. */
const STEPS = [100, 50, 25, 10] as const;
/** "auto" takes the longest period that gives the family this many colours. */
const FEWEST = 5;
const CENTURY = 100;

/** The century a year falls in: 1900 in the 19th, 1901 in the 20th. */
export const centuryOf = (year: number): number =>
  Math.floor((year - 1) / CENTURY) + 1;

/** The period a year falls in, counted from year 0; centuries as one names them. */
const indexIn = (year: number, step: number): number =>
  step === CENTURY ? centuryOf(year) : Math.floor(year / step);

/** A period's key: the number of its century, else its first year. */
const keyIn = (year: number, step: number): number =>
  step === CENTURY ? centuryOf(year) : indexIn(year, step) * step;

/** The length of a period: the one chosen, else the longest that gives enough colours. */
export const stepOf = (
  years: readonly number[],
  period: PosterPeriod
): number => {
  if (period !== "auto") {
    return Number(period);
  }
  if (years.length === 0) {
    return CENTURY;
  }
  const first = Math.min(...years);
  const last = Math.max(...years);
  return (
    STEPS.find(
      (step) => indexIn(last, step) - indexIn(first, step) + 1 >= FEWEST
    ) ??
    STEPS.at(-1) ??
    CENTURY
  );
};

/** Births by period: each person's key, and how a key is named. */
export interface Periods {
  keyOf: (id: string) => string | null;
  labelOf: (key: string) => string;
}

/**
 * Every person's period of birth. A century is named in words ("19th
 * century"); shorter periods by their years ("1850–1874").
 */
export const periodsOf = (
  snapshot: TreeSnapshot,
  period: PosterPeriod,
  century: (century: number) => string
): Periods => {
  const born = new Map<string, number>();
  for (const id of snapshot.persons.keys()) {
    const year = yearOfEvent(birthOf(snapshot, id));
    if (year !== null) {
      born.set(id, year);
    }
  }
  const step = stepOf([...born.values()], period);
  return {
    keyOf: (id) => {
      const year = born.get(id);
      return year === undefined ? null : String(keyIn(year, step));
    },
    labelOf: (key) => {
      const start = Number(key);
      return step === CENTURY ? century(start) : `${start}–${start + step - 1}`;
    },
  };
};
