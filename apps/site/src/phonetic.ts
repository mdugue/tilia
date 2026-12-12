/**
 * Kölner Phonetik (Postel 1969), the sound code the search of Urahn uses for
 * names (`packages/core/src/phonetics/cologne.ts`): names that sound alike,
 * like "Meier" and "Mayr", get the same digits. The site has no packages,
 * so the code stands here once more; a test keeps both the same.
 */

const SPECIAL_LETTERS: readonly (readonly [string, string])[] = [
  ["ß", "ss"],
  ["æ", "ae"],
  ["œ", "oe"],
  ["ø", "o"],
  ["ł", "l"],
];
const COMBINING_MARKS = /\p{M}+/gu;
const NON_LATIN_LETTER = /[^a-z]+/gu;

const latinLetters = (name: string): string => {
  let folded = name.toLowerCase();
  for (const [letter, replacement] of SPECIAL_LETTERS) {
    folded = folded.replaceAll(letter, replacement);
  }
  return folded
    .normalize("NFD")
    .replaceAll(COMBINING_MARKS, "")
    .replaceAll(NON_LATIN_LETTER, "");
};

const SIMPLE_GROUPS: readonly (readonly [string, string])[] = [
  ["aeijouy", "0"],
  ["h", ""],
  ["b", "1"],
  ["fvw", "3"],
  ["gkq", "4"],
  ["l", "5"],
  ["mn", "6"],
  ["r", "7"],
  ["sz", "8"],
];
const SIMPLE_CODES = new Map<string, string>(
  SIMPLE_GROUPS.flatMap(([letters, code]) =>
    letters.split("").map((letter): [string, string] => [letter, code])
  )
);
const SIBILANT_FOLLOWERS = "csz";
const HARD_C_INITIAL_FOLLOWERS = "ahkloqrux";
const HARD_C_FOLLOWERS = "ahkoqux";

const codeOf = (
  letter: string,
  previous: string,
  next: string,
  initial: boolean
): string => {
  const simple = SIMPLE_CODES.get(letter);
  if (simple !== undefined) {
    return simple;
  }
  switch (letter) {
    case "c": {
      if (initial) {
        return HARD_C_INITIAL_FOLLOWERS.includes(next) && next ? "4" : "8";
      }
      if (previous === "s" || previous === "z") {
        return "8";
      }
      return HARD_C_FOLLOWERS.includes(next) && next ? "4" : "8";
    }
    case "d":
    case "t": {
      return SIBILANT_FOLLOWERS.includes(next) && next ? "8" : "2";
    }
    case "p": {
      return next === "h" ? "3" : "1";
    }
    case "x": {
      return "ckq".includes(previous) && previous ? "8" : "48";
    }
    default: {
      return "";
    }
  }
};

/** Every letter of a name with the digits it gets before they are merged. */
export const soundSteps = (
  name: string
): readonly (readonly [string, string])[] => {
  const letters = latinLetters(name);
  return letters
    .split("")
    .map((letter, index) => [
      letter,
      codeOf(
        letter,
        letters.charAt(index - 1),
        letters.charAt(index + 1),
        index === 0
      ),
    ]);
};

/** The sound code of a name: "Lindner" and "Lindtner" both give "56267". */
export const soundCode = (name: string): string => {
  const raw = soundSteps(name)
    .map(([, code]) => code)
    .join("");
  let result = "";
  let previous = "";
  for (const digit of raw) {
    const isLeading = result === "" && previous === "";
    if (digit !== previous && (digit !== "0" || isLeading)) {
      result += digit;
    }
    previous = digit;
  }
  return result;
};
