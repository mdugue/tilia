import { normalizeName } from "@urahn/core";

const COMBINING_MARK = /^\p{M}$/u;

export interface TextPart {
  text: string;
  hit: boolean;
}

interface Folded {
  /** `text` as the search sees it, one space per character it ignores. */
  key: string;
  /** For every character of `key`, where its source starts in `text`. */
  starts: number[];
  /** … and where that source ends. */
  ends: number[];
}

const PLAIN = /^[a-z0-9]$/u;

/** What the other characters fold to; a text has few different ones. */
const characterKeys = new Map<string, string>();

/** The search key of one character; most are plain and need no folding. */
const keyOf = (character: string): string => {
  if (PLAIN.test(character)) {
    return character;
  }
  const known = characterKeys.get(character);
  if (known !== undefined) {
    return known;
  }
  const key = normalizeName(character) || " ";
  characterKeys.set(character, key);
  return key;
};

/**
 * Folds character by character, so every position of the search key leads
 * back into the text as written ("ß" becomes "ss", both from one letter).
 */
const fold = (text: string): Folded => {
  const folded: Folded = { ends: [], key: "", starts: [] };
  let position = 0;
  for (const character of text) {
    const end = position + character.length;
    if (COMBINING_MARK.test(character)) {
      // A separate accent belongs to the letter in front of it.
      if (folded.ends.length > 0) {
        folded.ends[folded.ends.length - 1] = end;
      }
    } else {
      // One entry per code unit of the key, as `indexOf` counts them: a
      // letter beyond the BMP ("𠮷") is two units from one character.
      for (const unit of keyOf(character).split("")) {
        folded.key += unit;
        folded.starts.push(position);
        folded.ends.push(end);
      }
    }
    position = end;
  }
  return folded;
};

type Range = [start: number, end: number];

/** Where the words stand in the text; finds that touch or overlap are one. */
const rangesOf = (folded: Folded, words: readonly string[]): Range[] => {
  const found: Range[] = [];
  for (const word of words) {
    let from = folded.key.indexOf(word);
    while (from !== -1) {
      const last = from + word.length - 1;
      found.push([folded.starts[from] ?? 0, folded.ends[last] ?? 0]);
      from = folded.key.indexOf(word, from + word.length);
    }
  }
  const merged: Range[] = [];
  for (const range of found.toSorted((a, b) => a[0] - b[0])) {
    const previous = merged.at(-1);
    if (previous && range[0] <= previous[1]) {
      previous[1] = Math.max(previous[1], range[1]);
    } else {
      merged.push(range);
    }
  }
  return merged;
};

/**
 * Splits `text` where it contains one of the searched words, compared the
 * way the search compares (case and diacritics do not count), so what is
 * marked is exactly what was found.
 */
export const highlightParts = (
  text: string,
  words: readonly string[]
): TextPart[] => {
  if (words.length === 0 || text === "") {
    return [{ hit: false, text }];
  }
  const parts: TextPart[] = [];
  let position = 0;
  for (const [start, end] of rangesOf(fold(text), words)) {
    if (start > position) {
      parts.push({ hit: false, text: text.slice(position, start) });
    }
    parts.push({ hit: true, text: text.slice(start, end) });
    position = end;
  }
  if (position < text.length) {
    parts.push({ hit: false, text: text.slice(position) });
  }
  return parts;
};

const LEAD_LENGTH = 24;
const EXCERPT_LENGTH = 160;
const LINE_BREAKS = /\s+/gu;
const ELLIPSIS = "…";
const WORD_BREAK = /\s/u;
/** Code points above this take two code units in a string. */
const LAST_SINGLE_UNIT = 0xff_ff;

/**
 * Where the excerpt starts: at a word, a few words ahead of the find. Where
 * no word begins nearby (one long run of letters), it starts inside the run,
 * so the find stays in the excerpt.
 */
const excerptStart = (text: string, found: number): number => {
  if (found <= LEAD_LENGTH) {
    return 0;
  }
  const before = found - LEAD_LENGTH;
  const earliest = Math.max(before - LEAD_LENGTH, 0);
  let at = before;
  while (at >= earliest) {
    if (WORD_BREAK.test(text.charAt(at))) {
      return at + 1;
    }
    at -= 1;
  }
  return earliest === 0 ? 0 : before;
};

/** A cut at `at` would part the two halves of one character ("𠮷", an emoji). */
const splitsPair = (text: string, at: number): boolean =>
  at > 0 &&
  at < text.length &&
  (text.codePointAt(at - 1) ?? 0) > LAST_SINGLE_UNIT;

/**
 * The stretch of a long text around the first place one of the searched
 * words was found, so the find is in view where the line is short.
 */
export const excerptOf = (text: string, words: readonly string[]): string => {
  const { key, starts } = fold(text);
  const padded = ` ${key}`;
  let first = -1;
  for (const word of words) {
    // A word that begins with it, else the first place it occurs in.
    const start = padded.indexOf(` ${word}`);
    const at = start === -1 ? key.indexOf(word) : start;
    if (at !== -1 && (first === -1 || at < first)) {
      first = at;
    }
  }
  const found = first === -1 ? 0 : (starts[first] ?? 0);
  const start = excerptStart(text, found);
  const from = splitsPair(text, start) ? start - 1 : start;
  const limit = from + EXCERPT_LENGTH;
  const to = splitsPair(text, limit) ? limit + 1 : limit;
  const cut = text.slice(from, to);
  const body = cut.replaceAll(LINE_BREAKS, " ").trim();
  const head = from > 0 ? `${ELLIPSIS} ` : "";
  const tail = to < text.length ? ` ${ELLIPSIS}` : "";
  return `${head}${body}${tail}`;
};
