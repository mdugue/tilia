import { formatYearRange } from "@urahn/core";

import type { PosterWords } from "../layout";
import { GUESSED_METRICS, measureWith } from "../metrics";

/** Plain words for the layouts in tests. */
export const WORDS: PosterWords = {
  branch: (name) => `Branch ${name}`,
  century: (century) => `Century ${century}`,
  around: (year) => `Around ${year}`,
  apart: "Apart",
  generation: (generation) => `Generation ${generation}`,
  leads: ["Branch", "Side", "Stem"],
  name: (personId) => personId,
  shortName: (personId) => personId,
  role: () => "",
  side: (name) => `Side ${name}`,
  stem: (name) => `Stem ${name}`,
  unknown: "Not recorded",
  nameStyle: "full",
  unnamed: "?",
  width: measureWith(GUESSED_METRICS),
  yearRange: (from, to) => formatYearRange(from, to, "de"),
  years: () => "1800–1870",
};
