import type { PosterWords } from "../layout";
import { GUESSED_METRICS, measureWith } from "../metrics";

/** Plain words for the layouts in tests. */
export const WORDS: PosterWords = {
  branch: (name) => `Branch ${name}`,
  century: (century) => `Century ${century}`,
  childOf: (name) => `Child of ${name}`,
  childrenApart: (count) => `${count} children apart`,
  circleRole: (member) => member.kin ?? member.role?.role ?? "",
  name: (personId) => personId,
  side: (name) => `Side ${name}`,
  stem: (name) => `Stem ${name}`,
  unknown: "Not recorded",
  nameStyle: "full",
  unnamed: "?",
  width: measureWith(GUESSED_METRICS),
  years: () => "1800–1870",
};
