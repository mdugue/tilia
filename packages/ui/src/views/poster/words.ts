import { formatYear, formatYearRange } from "@urahn/core";
import type { Locale, NameStyle } from "@urahn/core";

import type { PosterWords } from "./layout";
import { measureWith } from "./metrics";
import type { FontMetrics } from "./metrics";

/**
 * The words of a poster as plain data, so a layout can run in a worker:
 * names and lifespans looked up once, sentences as templates in which
 * `SLOT` stands for the name or number, counted forms ahead of time.
 */
export interface PosterWordsData {
  locale: Locale;
  names: ReadonlyMap<string, string>;
  /** The same in short, for the partners in someone's box. */
  shortNames: ReadonlyMap<string, string>;
  years: ReadonlyMap<string, string>;
  unnamed: string;
  /** How the names above were written: in full or short. */
  nameStyle: NameStyle;
  branch: string;
  century: string;
  around: string;
  apart: string;
  side: string;
  stem: string;
  unknown: string;
  /** A tree's generations by distance: above the person, and below. */
  generations: { up: readonly string[]; down: readonly string[] };
  /** The widths of the letters in the poster's font. */
  metrics: FontMetrics;
}

/** Where a template takes its name or number. */
export const SLOT = "\u{E000}";

const fill = (template: string, value: string | number): string =>
  // As a function: "$&" in a name would else stand for the slot.
  template.replace(SLOT, () => String(value));

/** What a template says before its name, where the name comes last. */
const leadOf = (template: string): string[] =>
  template.endsWith(SLOT) && template.trim().length > SLOT.length
    ? [template.slice(0, -SLOT.length).trim()]
    : [];

export const wordsFromData = (data: PosterWordsData): PosterWords => ({
  leads: [data.side, data.branch, data.stem].flatMap(leadOf),
  branch: (name) => fill(data.branch, name),
  century: (century) => fill(data.century, century),
  around: (year) => fill(data.around, formatYear(year, data.locale)),
  apart: data.apart,
  generation: (generation) =>
    (generation > 0
      ? data.generations.up[generation]
      : data.generations.down[-generation]) ?? "",
  name: (personId) => data.names.get(personId) ?? data.unnamed,
  nameStyle: data.nameStyle,
  // Only a fan has a ring, and the page lays a fan out itself.
  role: () => "",
  shortName: (personId) => data.shortNames.get(personId) ?? data.unnamed,
  side: (name) => fill(data.side, name),
  stem: (name) => fill(data.stem, name),
  unknown: data.unknown,
  unnamed: data.unnamed,
  width: measureWith(data.metrics),
  yearRange: (from, to) => formatYearRange(from, to, data.locale),
  years: (personId) => data.years.get(personId) ?? "",
});
