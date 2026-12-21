import type { NameStyle } from "@urahn/core";

import type { PosterWords } from "./layout";
import { measureWith } from "./metrics";
import type { FontMetrics } from "./metrics";

/**
 * The words of a poster as plain data, so a layout can run in a worker:
 * names and lifespans looked up once, sentences as templates in which
 * `SLOT` stands for the name or number, counted forms ahead of time.
 */
export interface PosterWordsData {
  names: ReadonlyMap<string, string>;
  years: ReadonlyMap<string, string>;
  unnamed: string;
  /** How the names above were written: in full or short. */
  nameStyle: NameStyle;
  branch: string;
  century: string;
  childOf: string;
  side: string;
  stem: string;
  unknown: string;
  /** A tree's generations by distance: above the person, and below. */
  generations: { up: readonly string[]; down: readonly string[] };
  /** "1 child apart", "2 children apart" … by count, from 0 to `COUNTED`. */
  childrenApart: readonly string[];
  /** The widths of the letters in the poster's font. */
  metrics: FontMetrics;
}

/** Where a template takes its name or number. */
export const SLOT = "\u{E000}";

/** Children apart, counted ahead of time; no family has more. */
export const COUNTED = 200;

const fill = (template: string, value: string | number): string =>
  template.replace(SLOT, String(value));

/** What a template says before its name, where the name comes last. */
const leadOf = (template: string): string[] =>
  template.endsWith(SLOT) && template.trim().length > SLOT.length
    ? [template.slice(0, -SLOT.length).trim()]
    : [];

export const wordsFromData = (data: PosterWordsData): PosterWords => ({
  leads: [data.side, data.branch, data.stem].flatMap(leadOf),
  branch: (name) => fill(data.branch, name),
  century: (century) => fill(data.century, century),
  childOf: (name) => fill(data.childOf, name),
  childrenApart: (count) => data.childrenApart[count] ?? String(count),
  generation: (generation) =>
    (generation > 0
      ? data.generations.up[generation]
      : data.generations.down[-generation]) ?? "",
  name: (personId) => data.names.get(personId) ?? data.unnamed,
  nameStyle: data.nameStyle,
  side: (name) => fill(data.side, name),
  stem: (name) => fill(data.stem, name),
  unknown: data.unknown,
  unnamed: data.unnamed,
  width: measureWith(data.metrics),
  years: (personId) => data.years.get(personId) ?? "",
});
