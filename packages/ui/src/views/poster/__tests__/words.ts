import type { PosterWords } from "../layout";

/** Plain words for the layouts in tests. */
export const WORDS: PosterWords = {
  branch: (name) => `Branch ${name}`,
  century: (century) => `Century ${century}`,
  childOf: (name) => `Child of ${name}`,
  childrenApart: (count) => `${count} children apart`,
  name: (personId) => personId,
  side: (name) => `Side ${name}`,
  stem: (name) => `Stem ${name}`,
  unnamed: "?",
  years: () => "1800–1870",
};
