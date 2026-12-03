import { normalizeName } from "@urahn/core";

/**
 * The free-text search of the registers: what a record is found by, and how
 * good a hit is. Pure, so a register only says which texts a record has.
 */

/** The words of a search text as every search compares them. */
export const searchWords = (query: string): string[] =>
  normalizeName(query).split(" ").filter(Boolean);

/** A search key in which every word stands between two spaces. */
export const searchKey = (text: string): string => ` ${normalizeName(text)} `;

/** One text of a record that its row in the register does not show. */
export interface SearchText {
  /** Where the text stands, e.g. "event" or "note"; the register names it. */
  origin: string;
  /** The record `origin` speaks of, e.g. the event. */
  originId?: string;
  /** A fact of the record itself; a remark (note, finding) ranks after it. */
  fact: boolean;
  text: string;
  /** `text` as the search compares it (`searchKey`). */
  key: string;
}

/** What the search needs of one record. */
export interface SearchEntry {
  id: string;
  /** `searchKey` of every name the record goes by. */
  nameKey: string;
  /** The names apart, for a record found by one its row does not show. */
  names: readonly SearchText[];
  /** `searchKey` of the name as the row shows it. */
  shownNameKey: string;
  /** `searchKey` of what the row shows besides the name. */
  shownKey: string;
  /** Facts first, then remarks: the order hits are preferred in. */
  texts: readonly SearchText[];
}

/**
 * How good a hit is; lower ranks come first in the register. A name always
 * beats a text and a fact a remark; within those a whole word beats the
 * beginning of a word, and that a find inside one. So nothing is left out,
 * and a short search still shows the likely hits first.
 */
export const RANK = {
  nameStart: 0,
  name: 1,
  factWhole: 2,
  factStart: 3,
  factInside: 4,
  remarkWhole: 5,
  remarkStart: 6,
  remarkInside: 7,
} as const;

const FACT_RANKS = [RANK.factWhole, RANK.factStart, RANK.factInside] as const;
const REMARK_RANKS = [
  RANK.remarkWhole,
  RANK.remarkStart,
  RANK.remarkInside,
] as const;

export interface Find {
  rank: number;
  /** The text to show an excerpt of; `null` when the row explains the hit. */
  text: SearchText | null;
  /** The searched words the row does not show: what the excerpt is about. */
  words: readonly string[];
}

/** A searched word with the forms it is looked for in, built once per search. */
interface Needle {
  word: string;
  start: string;
  whole: string;
}

const needleOf = (word: string): Needle => ({
  start: ` ${word}`,
  whole: ` ${word} `,
  word,
});

/** 0 a whole word, 1 the beginning of one, 2 inside one; `null` when absent. */
const levelOf = (key: string, needle: Needle): 0 | 1 | 2 | null => {
  if (!key.includes(needle.word)) {
    return null;
  }
  if (key.includes(needle.whole)) {
    return 0;
  }
  return key.includes(needle.start) ? 1 : 2;
};

interface Match {
  /** How many of the words the text contains. */
  words: number;
  /** The weakest of those matches. */
  level: 0 | 1 | 2;
}

const NO_MATCH: Match = { level: 0, words: 0 };

/** Looks for `needles` in `key` and ticks off the found ones in `open`. */
const matchOf = (
  key: string,
  needles: readonly Needle[],
  open: Set<Needle>
) => {
  let match = NO_MATCH;
  for (const needle of needles) {
    const level = levelOf(key, needle);
    if (level !== null) {
      open.delete(needle);
      match = {
        level: level > match.level ? level : match.level,
        words: match.words + 1,
      };
    }
  }
  return match;
};

/**
 * More words always win. A closer match of as many words wins only among
 * texts of one kind, so a remark never takes the place of a fact.
 */
const isBetter = (match: Match, best: Match, sameKind: boolean): boolean =>
  match.words > best.words ||
  (sameKind &&
    match.words === best.words &&
    match.words > 0 &&
    match.level < best.level);

const IN_ROW: Pick<Find, "text" | "words"> = { text: null, words: [] };

/** The name to show when the row's own does not hold every searched word. */
const hiddenName = (
  entry: SearchEntry,
  needles: readonly Needle[]
): Pick<Find, "text" | "words"> => {
  const words = needles
    .filter((needle) => !entry.shownNameKey.includes(needle.word))
    .map((needle) => needle.word);
  const text =
    words.length > 0
      ? entry.names.find((name) =>
          words.some((word) => name.key.includes(word))
        )
      : undefined;
  return text ? { text, words } : IN_ROW;
};

const findIn = (
  entry: SearchEntry,
  needles: readonly Needle[]
): Find | null => {
  const beyondNames = needles.filter(
    (needle) => !entry.nameKey.includes(needle.word)
  );
  if (beyondNames.length === 0) {
    const starts = needles.every((needle) =>
      entry.nameKey.includes(needle.start)
    );
    return {
      rank: starts ? RANK.nameStart : RANK.name,
      ...hiddenName(entry, needles),
    };
  }
  // What the row shows needs no excerpt, but counts like a fact.
  const unexplained = new Set(beyondNames);
  const shown = matchOf(entry.shownKey, beyondNames, unexplained);
  if (unexplained.size === 0) {
    return { rank: FACT_RANKS[shown.level], text: null, words: [] };
  }
  // The excerpt is of the text that holds most of what the row does not show.
  const wanted = [...unexplained];
  let best = NO_MATCH;
  let text: SearchText | null = null;
  for (const candidate of entry.texts) {
    const match = matchOf(candidate.key, wanted, unexplained);
    // Earlier texts win a tie: facts stand before remarks.
    if (isBetter(match, best, !text || candidate.fact === text.fact)) {
      best = match;
      text = candidate;
    }
  }
  if (unexplained.size > 0 || !text) {
    return null;
  }
  const ranks = text.fact ? FACT_RANKS : REMARK_RANKS;
  const level =
    shown.words > 0 && shown.level > best.level ? shown.level : best.level;
  return {
    rank: ranks[level],
    text,
    words: wanted.map((needle) => needle.word),
  };
};

export interface SearchResult {
  /** By record id, for every record found. */
  finds: ReadonlyMap<string, Find>;
  /** `rank` of `DataTable`: better hits first. */
  rank: (row: { id: string }) => number;
}

/**
 * Finds the records that contain every word of the query, in a name or in
 * one of their texts, wherever the word stands. `null` without a query.
 */
export const searchEntries = (
  entries: Iterable<SearchEntry>,
  query: string
): SearchResult | null => {
  const needles = searchWords(query).map(needleOf);
  if (needles.length === 0) {
    return null;
  }
  const finds = new Map<string, Find>();
  for (const entry of entries) {
    const find = findIn(entry, needles);
    if (find) {
      finds.set(entry.id, find);
    }
  }
  return {
    finds,
    rank: (row) => finds.get(row.id)?.rank ?? RANK.remarkInside,
  };
};
