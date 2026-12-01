import { normalizeName } from "@tilia/core";

const COMBINING_MARK = /^\p{M}$/u;

export interface TextPart {
  text: string;
  hit: boolean;
}

/** The words of a search text as the registers compare them. */
export const searchWords = (query: string): string[] =>
  normalizeName(query).split(" ").filter(Boolean);

interface Folded {
  /** `text` as the search sees it, one space per character it ignores. */
  key: string;
  /** For every character of `key`, where its source starts in `text`. */
  starts: number[];
  /** … and where that source ends. */
  ends: number[];
}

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
      for (const part of normalizeName(character) || " ") {
        folded.key += part;
        folded.starts.push(position);
        folded.ends.push(end);
      }
    }
    position = end;
  }
  return folded;
};

type Range = readonly [start: number, end: number];

const rangesOf = (folded: Folded, words: readonly string[]): Range[] => {
  const ranges: Range[] = [];
  for (const word of words) {
    let from = folded.key.indexOf(word);
    while (from !== -1) {
      const last = from + word.length - 1;
      ranges.push([folded.starts[from] ?? 0, folded.ends[last] ?? 0]);
      from = folded.key.indexOf(word, from + word.length);
    }
  }
  return ranges.toSorted((a, b) => a[0] - b[0]);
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
    // Overlapping finds ("an" and "anna") read as one mark.
    const from = Math.max(start, position);
    if (end > from) {
      if (from > position) {
        parts.push({ hit: false, text: text.slice(position, from) });
      }
      const last = parts.at(-1);
      if (last?.hit && from === position) {
        last.text += text.slice(from, end);
      } else {
        parts.push({ hit: true, text: text.slice(from, end) });
      }
      position = end;
    }
  }
  if (position < text.length) {
    parts.push({ hit: false, text: text.slice(position) });
  }
  return parts.length > 0 ? parts : [{ hit: false, text }];
};

/** A search key in which every word stands between two spaces. */
export const proseKey = (text: string): string => ` ${normalizeName(text)} `;

/** Whether a word of the text begins with `word`. */
export const hasWordStart = (key: string, word: string): boolean =>
  key.includes(` ${word}`);

/** Whether `word` is a whole word of the text. */
export const hasWord = (key: string, word: string): boolean =>
  key.includes(` ${word} `);

const LEAD_LENGTH = 24;
const EXCERPT_LENGTH = 160;
const LINE_BREAKS = /\s+/gu;
const ELLIPSIS = "…";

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
  // Start at a word, a few words ahead of the find.
  const lead = text.lastIndexOf(" ", Math.max(found - LEAD_LENGTH, 0));
  const from = found <= LEAD_LENGTH || lead === -1 ? 0 : lead + 1;
  const cut = text.slice(from, from + EXCERPT_LENGTH);
  const body = cut.replaceAll(LINE_BREAKS, " ").trim();
  const head = from > 0 ? `${ELLIPSIS} ` : "";
  const tail = from + EXCERPT_LENGTH < text.length ? ` ${ELLIPSIS}` : "";
  return `${head}${body}${tail}`;
};
