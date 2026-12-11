import { birthOf, fromCanonical, yearSpanOf } from "@urahn/core";
import type { LifeEvent, TreeSnapshot } from "@urahn/core";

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
/**
 * …and that still places this share of the births a century places: a
 * family whose earliest births are known only to the century ("between 1800
 * and 1899") goes by centuries rather than leave them without a colour.
 */
const KEPT = 0.9;
const CENTURY = 100;

/** The century a year falls in, as people count it: 1800–1899 is the 19th. */
export const centuryOf = (year: number): number =>
  Math.floor(year / CENTURY) + 1;

/** The period a year falls in, counted from year 0. */
const indexIn = (year: number, step: number): number => Math.floor(year / step);

/** A period's key: the number of its century, else its first year. */
const keyIn = (year: number, step: number): number =>
  step === CENTURY ? centuryOf(year) : indexIn(year, step) * step;

/** The years a birth may fall in: one year, or the span a date leaves open. */
export interface BirthSpan {
  from: number;
  to: number;
}

/** The period a birth falls in at `step`, if all its years lie in one. */
const periodOf = (span: BirthSpan, step: number): number | null =>
  indexIn(span.from, step) === indexIn(span.to, step)
    ? keyIn(span.from, step)
    : null;

/** How many births a step places, and in how many periods. */
const reach = (spans: readonly BirthSpan[], step: number) => {
  const placed = spans.filter((span) => periodOf(span, step) !== null);
  if (placed.length === 0) {
    return { colours: 0, placed: 0 };
  }
  const first = Math.min(...placed.map((span) => span.from));
  const last = Math.max(...placed.map((span) => span.to));
  return {
    colours: indexIn(last, step) - indexIn(first, step) + 1,
    placed: placed.length,
  };
};

/**
 * The length of a period: the one chosen, else the longest that gives
 * enough colours while it still places nearly every birth a century does.
 */
export const stepOf = (
  spans: readonly BirthSpan[],
  period: PosterPeriod
): number => {
  if (period !== "auto") {
    return Number(period);
  }
  const most = reach(spans, CENTURY).placed;
  return (
    STEPS.find((step) => {
      const { colours, placed } = reach(spans, step);
      return colours >= FEWEST && placed >= most * KEPT;
    }) ?? CENTURY
  );
};

/** Births by period: each person's key, and how a key is named. */
export interface Periods {
  keyOf: (id: string) => string | null;
  labelOf: (key: string) => string;
}

/**
 * A birth's years: the year it names, else the years a wide date leaves
 * open ("between 1800 and 1899"), which fit a century but not a decade.
 */
const birthSpan = (event: LifeEvent | undefined): BirthSpan | null => {
  const year = yearOfEvent(event);
  if (year !== null) {
    return { from: year, to: year };
  }
  return event?.dateValue ? yearSpanOf(fromCanonical(event.dateValue)) : null;
};

/**
 * Every person's period of birth, where its date fits one. A century is named in words ("19th
 * century"); shorter periods by their years ("1850–1874").
 */
export const periodsOf = (
  snapshot: TreeSnapshot,
  period: PosterPeriod,
  century: (century: number) => string
): Periods => {
  const born = new Map<string, BirthSpan>();
  for (const id of snapshot.persons.keys()) {
    const span = birthSpan(birthOf(snapshot, id));
    if (span) {
      born.set(id, span);
    }
  }
  const step = stepOf([...born.values()], period);
  return {
    keyOf: (id) => {
      const span = born.get(id);
      const key = span ? periodOf(span, step) : null;
      return key === null ? null : String(key);
    },
    labelOf: (key) => {
      const start = Number(key);
      return step === CENTURY ? century(start) : `${start}–${start + step - 1}`;
    },
  };
};
