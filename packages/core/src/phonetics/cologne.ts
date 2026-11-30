import { latinLetters } from "./normalize";

/** Neighbours of a letter; an empty string where there is none. */
interface LetterContext {
  previous: string;
  next: string;
  initial: boolean;
}

/** Letters whose code does not depend on their neighbours. */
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

const SIMPLE_CODES = new Map<string, string>();
for (const [letters, code] of SIMPLE_GROUPS) {
  for (const letter of letters) {
    SIMPLE_CODES.set(letter, code);
  }
}

const SIBILANT_FOLLOWERS = new Set(["c", "s", "z"]);
const HARD_C_INITIAL_FOLLOWERS = new Set("ahkloqrux");
const HARD_C_FOLLOWERS = new Set("ahkoqux");
const SOFT_C_PREDECESSORS = new Set(["s", "z"]);
const X_AS_S_PREDECESSORS = new Set(["c", "k", "q"]);

const codeOfC = ({ previous, next, initial }: LetterContext): string => {
  if (initial) {
    return HARD_C_INITIAL_FOLLOWERS.has(next) ? "4" : "8";
  }
  if (SOFT_C_PREDECESSORS.has(previous)) {
    return "8";
  }
  return HARD_C_FOLLOWERS.has(next) ? "4" : "8";
};

const CONTEXT_CODES: Record<string, (context: LetterContext) => string> = {
  c: codeOfC,
  d: ({ next }) => (SIBILANT_FOLLOWERS.has(next) ? "8" : "2"),
  p: ({ next }) => (next === "h" ? "3" : "1"),
  t: ({ next }) => (SIBILANT_FOLLOWERS.has(next) ? "8" : "2"),
  x: ({ previous }) => (X_AS_S_PREDECESSORS.has(previous) ? "8" : "48"),
};

const codeOf = (letter: string, context: LetterContext): string =>
  SIMPLE_CODES.get(letter) ?? CONTEXT_CODES[letter]?.(context) ?? "";

/**
 * Kölner Phonetik (Postel 1969). Letters are coded with the published
 * context table, runs of the same digit collapse to one, and every "0"
 * except a leading one is dropped. Umlauts count as vowels, ß as S.
 */
export const colognePhonetic = (name: string): string => {
  const letters = latinLetters(name);
  let raw = "";
  let index = 0;
  for (const letter of letters) {
    raw += codeOf(letter, {
      initial: index === 0,
      next: letters.charAt(index + 1),
      previous: letters.charAt(index - 1),
    });
    index += 1;
  }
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
