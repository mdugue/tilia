/**
 * What a Kekulé number says, worked out in the visitor's browser by the
 * calculator in the lexicon: the way from the person with number 1, step by
 * step. Read in binary, every digit after the first is one step: 0 to the
 * father, 1 to the mother.
 */

export type KekuleStep = "father" | "mother";

/** Numbers above this have more than 30 generations; nobody needs them. */
export const KEKULE_MAX = 2 ** 30 - 1;

/** The steps from number 1 outwards to `number`; empty for 1 itself. */
export const kekuleSteps = (number: number): KekuleStep[] =>
  number
    .toString(2)
    .slice(1)
    .split("")
    .map((digit) => (digit === "0" ? "father" : "mother"));

/** The generation of a number, counting the person with number 1 as the first. */
export const kekuleGeneration = (number: number): number =>
  number.toString(2).length;

const DIGITS = /^\d{1,10}$/u;

/** A whole number the calculator can answer for, or null. */
export const kekuleNumber = (input: string): number | null => {
  const trimmed = input.trim();
  if (!DIGITS.test(trimmed)) {
    return null;
  }
  const number = Number(trimmed);
  return number >= 1 && number <= KEKULE_MAX ? number : null;
};

/** The texts the answer is made of, as the lexicon carries them. */
export interface KekuleTexts {
  facts: string;
  one: string;
  order: "inward" | "outward";
  result: string;
  words: {
    father: string;
    fatherOf: string;
    mother: string;
    motherOf: string;
  };
}

/** The words of the way from number 1 to `number`, in the order of the language. */
export const kekulePath = (number: number, texts: KekuleTexts): string => {
  const { words } = texts;
  const steps = kekuleSteps(number);
  const noun = (step: KekuleStep): string =>
    step === "father" ? words.father : words.mother;
  const linked = (step: KekuleStep): string =>
    step === "father" ? words.fatherOf : words.motherOf;
  const last = steps.at(-1);
  if (!last) {
    return "";
  }
  const before = steps.slice(0, -1).map(linked);
  return texts.order === "inward"
    ? [noun(last), ...before.toReversed()].join(" ")
    : [...before, noun(last)].join(" ");
};

const fill = (template: string, values: Record<string, string>): string =>
  template.replaceAll(
    /\{(?<key>\w+)\}/gu,
    (whole, key: string) => values[key] ?? whole
  );

/** The two sentences the calculator shows for a number from 1 up. */
export const kekuleAnswer = (
  number: number,
  texts: KekuleTexts,
  locale: string
): readonly string[] => {
  if (number === 1) {
    return [texts.one];
  }
  const format = new Intl.NumberFormat(locale);
  return [
    fill(texts.result, {
      n: format.format(number),
      path: kekulePath(number, texts),
    }),
    fill(texts.facts, {
      child: format.format(Math.floor(number / 2)),
      father: format.format(number * 2),
      generation: format.format(kekuleGeneration(number)),
      mother: format.format(number * 2 + 1),
    }),
  ];
};
