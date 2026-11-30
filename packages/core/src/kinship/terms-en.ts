import { pickForm } from "./lang";
import type { Form, Lang, Stem, TermExtra } from "./lang";

/*
 * English kinship terms.
 *
 * Direct line: father, grandfather, great-grandfather, then counted greats:
 * "2nd great-grandfather" (= great-great-grandfather), "3rd great-…".
 * Uncles: uncle, great-uncle (grandparent's sibling), great-grand-uncle,
 * "2nd great-grand-uncle"; nephews: nephew, grand-nephew,
 * great-grand-nephew, "2nd great-grand-nephew".
 * Cousins: degree = min(up, down) - 1, removal = |up - down|:
 * "first cousin", "second cousin twice removed", "third cousin 3 times
 * removed".
 */

const PARENT: Stem = ["father", "mother", "parent"];
const CHILD: Stem = ["son", "daughter", "child"];
const SIBLING: Stem = ["brother", "sister", "sibling"];
const UNCLE: Stem = ["uncle", "aunt", null];
const NEPHEW: Stem = ["nephew", "niece", null];
const SPOUSE: Stem = ["husband", "wife", "spouse"];
const PARTNER: Stem = ["partner", "partner", "partner"];

const ORDINAL_WORDS = [
  "",
  "first",
  "second",
  "third",
  "fourth",
  "fifth",
  "sixth",
  "seventh",
  "eighth",
  "ninth",
  "tenth",
];
const ORDINAL_SUFFIXES = ["th", "st", "nd", "rd"];
const TEN = 10;
const HUNDRED = 100;
const TEENS_START = 11;
const TEENS_END = 13;

/** 1 => "1st", 2 => "2nd", 11 => "11th", 23 => "23rd". */
export const ordinal = (value: number): string => {
  const lastTwo = value % HUNDRED;
  const isTeen = lastTwo >= TEENS_START && lastTwo <= TEENS_END;
  const suffix = isTeen ? "th" : (ORDINAL_SUFFIXES[value % TEN] ?? "th");
  return `${value}${suffix}`;
};

const ordinalWord = (value: number): string =>
  ORDINAL_WORDS[value] ?? ordinal(value);

const REMOVALS = ["", " once removed", " twice removed"];

const removal = (generations: number): string =>
  REMOVALS[generations] ?? ` ${generations} times removed`;

const SECOND_GENERATION = 2;
const THIRD_GENERATION = 3;

/**
 * Generation prefix: nothing for 1, `second` for 2, "great-grand" for 3 and
 * counted greats from 4 on ("2nd great-grand").
 */
const generationPrefix = (
  generations: number,
  second: string,
  joiner: string
): string => {
  if (generations <= 1) {
    return "";
  }
  if (generations === SECOND_GENERATION) {
    return second;
  }
  if (generations === THIRD_GENERATION) {
    return `great-grand${joiner}`;
  }
  return `${ordinal(generations - 2)} great-grand${joiner}`;
};

interface Shape {
  stem: Stem;
  prefix: string;
}

const shapeOf = (up: number, down: number): Shape => {
  if (down === 0) {
    return { prefix: generationPrefix(up, "grand", ""), stem: PARENT };
  }
  if (up === 0) {
    return { prefix: generationPrefix(down, "grand", ""), stem: CHILD };
  }
  if (up === 1 && down === 1) {
    return { prefix: "", stem: SIBLING };
  }
  return down === 1
    ? { prefix: generationPrefix(up - 1, "great-", "-"), stem: UNCLE }
    : { prefix: generationPrefix(down - 1, "grand-", "-"), stem: NEPHEW };
};

const withExtra = (
  word: string,
  extra: TermExtra | null,
  shape: Shape
): string => {
  if (extra === null) {
    return word;
  }
  const decorators: Record<TermExtra, string> = {
    adopted: `${shape.stem === CHILD ? "adopted" : "adoptive"} ${word}`,
    foster: `foster ${word}`,
    half: `half-${word}`,
    "in-law": `${word}-in-law`,
    step: shape.prefix === "" ? `step${word}` : `step-${word}`,
  };
  return decorators[extra];
};

const cousin = (up: number, down: number, half: boolean): string => {
  const term = `${ordinalWord(Math.min(up, down) - 1)} cousin${removal(
    Math.abs(up - down)
  )}`;
  return half ? `half ${term}` : term;
};

const lineage = (
  up: number,
  down: number,
  form: Form,
  extra: TermExtra | null
): string => {
  if (up > 1 && down > 1) {
    return cousin(up, down, extra === "half");
  }
  const shape = shapeOf(up, down);
  return pickForm(shape.stem, form, (word) =>
    withExtra(shape.prefix + word, extra, shape)
  );
};

export const english: Lang = {
  byMarriage: (term) => `${term} by marriage`,
  coInLaw: (form) => lineage(1, 1, form, "in-law"),
  guardian: "guardian",
  lineage,
  partner: (form, married) =>
    pickForm(married ? SPOUSE : PARTNER, form, (word) => word),
  qualifier: {
    adopted: "by adoption",
    foster: "by fostering",
    guardian: "by guardianship",
    step: "via step-family",
  },
  self: "same person",
  ward: "ward",
};
