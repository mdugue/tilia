/**
 * Writes a text so that the font Wiegel Kurrent shows it as Kurrent, the old
 * German handwriting. The font keeps its ligatures and the round s on
 * characters of their own (its manual names them), so the text is rewritten
 * before it is set: "ch" becomes "à", a round s "$". Runs on the site's
 * build and in the visitor's browser.
 */

/** The pairs the font joins into one shape, longest first. */
const LIGATURES: readonly (readonly [string, string])[] = [
  ["ch", "à"],
  ["ck", "á"],
  ["ff", "è"],
  ["fi", "é"],
  ["fl", "ò"],
  ["ft", "í"],
  ["mm", "È"],
  ["nn", "É"],
  ["ss", "ó"],
  ["St", "Ù"],
  ["st", "ù"],
  ["tt", "À"],
];

/** An s at the end of a word. */
const S_AT_END = /s(?!\p{L})/gu;

/**
 * An s before a consonant that starts a new syllable. Before c, h, p, s, t
 * and z the s stays long: it opens the syllable then, as in "sch", "sp",
 * "st" and "sz".
 */
const S_BEFORE_CONSONANT = /s(?=[bdfgjklmnqrvwxß])/gu;

/** Marks and accents taken off, except the umlauts; the font uses the accented letters for its ligatures. */
const plain = (text: string): string =>
  text
    .normalize("NFC")
    .replaceAll(/[àáâãåèéêëìíîïòóôõùúûÈÉÀÙ]/gu, (letter) =>
      letter.normalize("NFD").replaceAll(/\p{M}/gu, "")
    );

/**
 * The s at the end of a word or a syllable is written round. That is told
 * here from the next letter. Compounds like "Haustür" would need a
 * dictionary, so their s stays long.
 */
const roundS = (text: string): string =>
  text.replaceAll(S_AT_END, "$").replaceAll(S_BEFORE_CONSONANT, "$");

/** The text as the font Wiegel Kurrent needs it. */
export const toKurrent = (text: string): string => {
  let written = roundS(plain(text));
  for (const [pair, ligature] of LIGATURES) {
    written = written.replaceAll(pair, ligature);
  }
  return written;
};
