import { fromRoman } from "@urahn/core";

import type { RangeFilter } from "./model";

/** What a typed year expression means, in the terms of a range filter. */
export type YearRange = Pick<RangeFilter, "op" | "from" | "to">;

const YEAR = String.raw`(\d{3,4})`;
const DIGITS = /^\d+$/u;
const ABOUT_SPAN = 5;
const DECADE = 10;
const CENTURY = 100;

const pattern = (source: string): RegExp => new RegExp(`^${source}$`, "u");

const SPAN = pattern(
  String.raw`(?:von |zwischen |from |between |entre |desde |del? |du )?${YEAR}\s*(?:-|–|—|bis|und|to|and|hasta|até|ate|al?|au|à|y|et?)\s*${YEAR}`
);
const BEFORE = pattern(
  String.raw`(?:vor|before|antes(?: de)?|avant|<)\s*${YEAR}`
);
const UNTIL = pattern(
  String.raw`(?:bis|until|till|hasta|até|ate|jusqu['’]en|<=)\s*${YEAR}`
);
const AFTER = pattern(
  String.raw`(?:nach|after|despu[ée]s(?: de)?|depois(?: de)?|ap[óo]s|apr[èe]s|>)\s*${YEAR}`
);
const SINCE = pattern(
  String.raw`(?:ab|seit|from|since|desde|depuis|[àa] partir de|>=)\s*${YEAR}`
);
const ABOUT = pattern(
  String.raw`(?:um|ca\.?|circa|about|around|hacia|vers|env\.?|cerca de|por volta de|~)\s*${YEAR}`
);
const DECADE_OF = pattern(String.raw`(\d{2,3}0)(?:er|s|'s)(?: jahre)?`);
/** "años 1840", "années 1840", "anos 1840", "década de 1840". */
const DECADE_NAMED = pattern(
  String.raw`(?:a[ñn]os|ann[ée]es|d[ée]cada de)\s*(\d{2,3}0)`
);
const CENTURY_OF = pattern(
  String.raw`(\d{1,2})(?:\.|st|nd|rd|th)?\s*(?:jh\.?|jhd\.?|jahrhundert|c\.?|cent\.?|century)`
);
const CENTURY_NUMBER = String.raw`(\d{1,2}|[ivx]+)`;
/** "siglo XVIII", "s. XVIII", "século XVIII", "séc. 18". */
const CENTURY_AFTER = pattern(
  String.raw`(?:siglo|s\.|s[ée]culo|s[ée]c\.?)\s*${CENTURY_NUMBER}`
);
/** "XVIIIe siècle", "18e s." */
const CENTURY_BEFORE = pattern(
  String.raw`${CENTURY_NUMBER}\s*(?:e|ème|eme)?\s*(?:si[èe]cle|s\.)`
);
const EXACT = pattern(String.raw`(\d{4})`);

const between = (from: number | null, to: number | null): YearRange => ({
  from,
  op: "between",
  to,
});

const numberAt = (match: RegExpExecArray, group: number): number =>
  Number(match[group]);

/** A century in digits or as a Roman numeral; `null` if it is neither. */
const centuryAt = (match: RegExpExecArray | null): number | null => {
  const text = match?.[1];
  if (text === undefined) {
    return null;
  }
  return DIGITS.test(text) ? Number(text) : fromRoman(text);
};

/** Ends in a three-digit number: most likely a year one digit short. */
const HALF_TYPED = /(?<!\d)\d{3}$/u;

/**
 * Reads how people write a time: "1850", "1800–1850", "vor 1750",
 * "ab 1900", "um 1820", "1840er", "18. Jh.", and the same in English,
 * Spanish ("siglo XVIII"), French and Portuguese. `null`
 * while the text is not (yet) one of these. `whileTyping` also holds back
 * a year that may still grow ("vor 175" on the way to "vor 1750").
 */
export const parseYearQuery = (
  text: string,
  whileTyping = false
): YearRange | null => {
  const query = text.trim().toLowerCase().replaceAll(/\s+/gu, " ");
  if (whileTyping && HALF_TYPED.test(query)) {
    return null;
  }
  const span = SPAN.exec(query);
  if (span) {
    const a = numberAt(span, 1);
    const b = numberAt(span, 2);
    return between(Math.min(a, b), Math.max(a, b));
  }
  const before = BEFORE.exec(query);
  if (before) {
    return { from: numberAt(before, 1), op: "before", to: null };
  }
  const until = UNTIL.exec(query);
  if (until) {
    return between(null, numberAt(until, 1));
  }
  const after = AFTER.exec(query);
  if (after) {
    return { from: numberAt(after, 1), op: "after", to: null };
  }
  const since = SINCE.exec(query);
  if (since) {
    return between(numberAt(since, 1), null);
  }
  const about = ABOUT.exec(query);
  if (about) {
    const year = numberAt(about, 1);
    return between(year - ABOUT_SPAN, year + ABOUT_SPAN);
  }
  const decade = DECADE_OF.exec(query) ?? DECADE_NAMED.exec(query);
  if (decade) {
    const start = numberAt(decade, 1);
    return between(start, start + DECADE - 1);
  }
  const century =
    centuryAt(CENTURY_OF.exec(query)) ??
    centuryAt(CENTURY_AFTER.exec(query)) ??
    centuryAt(CENTURY_BEFORE.exec(query));
  if (century !== null) {
    const start = (century - 1) * CENTURY;
    return between(start, start + CENTURY - 1);
  }
  const exact = EXACT.exec(query);
  return exact ? between(numberAt(exact, 1), numberAt(exact, 1)) : null;
};

/** The inclusive span of years a range filter lets through. */
export const spanOf = (range: YearRange): { low: number; high: number } => {
  if (range.op === "before") {
    return {
      high: (range.from ?? Number.POSITIVE_INFINITY) - 1,
      low: Number.NEGATIVE_INFINITY,
    };
  }
  if (range.op === "after") {
    return {
      high: Number.POSITIVE_INFINITY,
      low: (range.from ?? Number.NEGATIVE_INFINITY) + 1,
    };
  }
  return {
    high: range.to ?? Number.POSITIVE_INFINITY,
    low: range.from ?? Number.NEGATIVE_INFINITY,
  };
};

export interface YearBucket {
  /** First and last year of the bucket, both inclusive. */
  from: number;
  to: number;
  count: number;
}

const BUCKET_SIZES = [10, 20, 25, 50, 100, 200, 500] as const;

/** Earliest and latest year; `null` without years. */
export const yearBounds = (
  years: readonly number[]
): { min: number; max: number } | null => {
  if (years.length === 0) {
    return null;
  }
  let min = Number.POSITIVE_INFINITY;
  let max = Number.NEGATIVE_INFINITY;
  for (const year of years) {
    min = Math.min(min, year);
    max = Math.max(max, year);
  }
  return { max, min };
};

/**
 * A histogram over the years: decades when they fit into `maxBars`, else
 * the next coarser step. Empty buckets inside the span are kept, so gaps in
 * the records stay visible.
 */
export const yearBuckets = (
  years: readonly number[],
  maxBars: number
): YearBucket[] => {
  const bounds = yearBounds(years);
  if (!bounds) {
    return [];
  }
  const { max, min } = bounds;
  const size =
    BUCKET_SIZES.find(
      (step) => Math.floor(max / step) - Math.floor(min / step) < maxBars
    ) ??
    BUCKET_SIZES.at(-1) ??
    CENTURY;
  const first = Math.floor(min / size);
  const buckets = Array.from(
    { length: Math.floor(max / size) - first + 1 },
    (_unused, index): YearBucket => ({
      count: 0,
      from: (first + index) * size,
      to: (first + index + 1) * size - 1,
    })
  );
  for (const year of years) {
    const bucket = buckets[Math.floor(year / size) - first];
    if (bucket) {
      bucket.count += 1;
    }
  }
  return buckets;
};

export interface CenturyCount extends YearBucket {
  /** Ordinal of the century: 18 for 1700–1799. */
  century: number;
}

/** The centuries that occur, oldest first, with their number of records. */
export const centuryCounts = (years: readonly number[]): CenturyCount[] => {
  const counts = new Map<number, number>();
  for (const year of years) {
    const century = Math.floor(year / CENTURY) + 1;
    counts.set(century, (counts.get(century) ?? 0) + 1);
  }
  return [...counts.entries()]
    .toSorted(([a], [b]) => a - b)
    .map(([century, count]) => ({
      century,
      count,
      from: (century - 1) * CENTURY,
      to: century * CENTURY - 1,
    }));
};
