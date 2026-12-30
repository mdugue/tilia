import { birthOf, centuryOf } from "@urahn/core";
import type { TreeSnapshot } from "@urahn/core";

import { yearsOfEvent } from "../../lib/event-year";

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

/** The years a birth may fall in: one year, or the span a date leaves open. */
interface BirthSpan {
  from: number;
  to: number;
}

/** The first year of the period a birth falls in, if all its years lie in one. */
const periodOf = (span: BirthSpan, step: number): number | null => {
  const start = Math.floor(span.from / step);
  return start === Math.floor(span.to / step) ? start * step : null;
};

/** How many births a step places, and over how many periods they spread. */
const reach = (spans: Iterable<BirthSpan>, step: number) => {
  let placed = 0;
  let first = Infinity;
  let last = -Infinity;
  for (const span of spans) {
    if (periodOf(span, step) !== null) {
      placed += 1;
      first = Math.min(first, span.from);
      last = Math.max(last, span.to);
    }
  }
  const colours =
    placed === 0 ? 0 : Math.floor(last / step) - Math.floor(first / step) + 1;
  return { colours, placed };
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

/** Periods follow each other: their keys, first years, sort in time. */
export const inTimeOrder = (a: string, b: string): number =>
  Number(a) - Number(b);

/** Births by period: each person's key, and how a key is named. */
export interface Periods {
  keyOf: (id: string) => string | null;
  labelOf: (key: string) => string;
}

/** What a period is called. */
export interface PeriodWords {
  /** "18. Jh." for 18. */
  century: (century: number) => string;
  /** "1850–1874", and one year alone where both are the same. */
  yearRange: (from: number, to: number) => string;
}

/**
 * Every person's period of birth, where its date fits one; the key is the
 * period's first year. A century is named in words ("19th century"),
 * shorter periods by their years ("1850–1874").
 */
export const periodsOf = (
  snapshot: TreeSnapshot,
  period: PosterPeriod,
  words: PeriodWords
): Periods => {
  const born = new Map<string, BirthSpan>();
  for (const id of snapshot.persons.keys()) {
    const span = yearsOfEvent(birthOf(snapshot, id));
    if (span) {
      born.set(id, span);
    }
  }
  const step = stepOf([...born.values()], period);
  return {
    keyOf: (id) => {
      const span = born.get(id);
      const start = span ? periodOf(span, step) : null;
      return start === null ? null : String(start);
    },
    labelOf: (key) => {
      const start = Number(key);
      return step === CENTURY && start >= 0
        ? words.century(centuryOf(start))
        : words.yearRange(start, start + step - 1);
    },
  };
};
