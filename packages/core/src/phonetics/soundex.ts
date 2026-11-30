import { latinLetters } from "./normalize";

const SOUNDEX_LENGTH = 4;

const CODE_GROUPS: readonly (readonly [string, string])[] = [
  ["bfpv", "1"],
  ["cgjkqsxz", "2"],
  ["dt", "3"],
  ["l", "4"],
  ["mn", "5"],
  ["r", "6"],
];

const CODES = new Map<string, string>();
for (const [letters, code] of CODE_GROUPS) {
  for (const letter of letters) {
    CODES.set(letter, code);
  }
}

/** H and W are transparent: equal codes on both sides count as one. */
const TRANSPARENT = new Set(["h", "w"]);

/**
 * American Soundex as specified by the US National Archives: first letter
 * plus three digits. Adjacent letters with the same code (also across H/W,
 * and including the first letter) are coded once; vowels separate them.
 * Diacritics follow the German convention (ä -> a, ß -> ss).
 */
export const soundex = (name: string): string => {
  const letters = latinLetters(name);
  const first = letters.at(0);
  if (first === undefined) {
    return "";
  }
  let result = first.toUpperCase();
  let previous = CODES.get(first);
  for (const letter of letters.slice(1)) {
    if (result.length === SOUNDEX_LENGTH) {
      break;
    }
    if (TRANSPARENT.has(letter)) {
      continue;
    }
    const code = CODES.get(letter);
    if (code !== undefined && code !== previous) {
      result += code;
    }
    previous = code;
  }
  return result.padEnd(SOUNDEX_LENGTH, "0");
};
