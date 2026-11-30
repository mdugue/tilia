const COMBINING_MARKS = /\p{M}+/gu;
const NON_ALPHANUMERIC = /[^\p{L}\p{N}]+/gu;
const NON_LATIN_LETTER = /[^a-z]+/gu;

/** Letters that Unicode decomposition does not reduce to a base letter. */
const SPECIAL_LETTERS: readonly (readonly [string, string])[] = [
  ["ß", "ss"],
  ["æ", "ae"],
  ["œ", "oe"],
  ["ø", "o"],
  ["đ", "d"],
  ["ð", "d"],
  ["ł", "l"],
  ["þ", "th"],
];

/**
 * Lower-cases and strips diacritics (ä -> a, é -> e, ß -> ss). Everything that
 * is not a letter is left untouched.
 */
export const foldDiacritics = (text: string): string => {
  let folded = text.toLowerCase();
  for (const [letter, replacement] of SPECIAL_LETTERS) {
    folded = folded.replaceAll(letter, replacement);
  }
  return folded.normalize("NFD").replaceAll(COMBINING_MARKS, "");
};

/**
 * Search key for a name: lower-case, without diacritics, punctuation turned
 * into single spaces ("Müller-Lüdenscheidt" -> "muller ludenscheidt").
 */
export const normalizeName = (name: string): string =>
  foldDiacritics(name).replaceAll(NON_ALPHANUMERIC, " ").trim();

/** The plain a-z letters of a name, used as input of the phonetic codes. */
export const latinLetters = (name: string): string =>
  foldDiacritics(name).replaceAll(NON_LATIN_LETTER, "");
