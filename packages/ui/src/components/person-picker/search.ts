import { colognePhonetic, normalizeName, sortedPersons } from "@tilia/core";
import type { TreeSnapshot } from "@tilia/core";

export interface PickerEntry {
  id: string;
  /** Normalised words of every name variant (given, call name, surname …). */
  words: readonly string[];
  /** Cologne phonetic keys of all given names and surnames. */
  phoneticKeys: readonly string[];
}

export type PickerMatch = "name" | "phonetic";

export interface PickerHit {
  id: string;
  match: PickerMatch;
}

export interface SearchOptions {
  exclude?: ReadonlySet<string>;
  limit: number;
}

export interface SearchResult {
  hits: PickerHit[];
  /** All matches, including those cut off by `limit`. */
  total: number;
}

const PREFIX_SCORE = 0;
const CONTAINS_SCORE = 1;
const PHONETIC_SCORE = 2;
const MIN_PHONETIC_LENGTH = 3;

const wordsOf = (text: string): string[] =>
  normalizeName(text).split(" ").filter(Boolean);

/** One entry per person in display order, so equal scores stay sorted. */
export const buildPickerIndex = (
  snapshot: TreeSnapshot,
  locale: string
): PickerEntry[] =>
  sortedPersons(snapshot, locale).map((person) => {
    const words = new Set<string>();
    const keys = new Set<string>();
    for (const name of snapshot.namesByPerson.get(person.id) ?? []) {
      const parts = [
        name.given,
        name.callName,
        name.nickname,
        name.surnamePrefix,
        name.surname,
      ];
      for (const part of parts) {
        for (const word of wordsOf(part ?? "")) {
          words.add(word);
        }
      }
      for (const key of [name.cologneSurname, name.cologneGiven]) {
        if (key) {
          keys.add(key);
        }
      }
    }
    return { id: person.id, phoneticKeys: [...keys], words: [...words] };
  });

const nameScore = (
  entry: PickerEntry,
  queryWords: readonly string[]
): number | null => {
  let score = PREFIX_SCORE;
  for (const queryWord of queryWords) {
    if (entry.words.some((word) => word.startsWith(queryWord))) {
      continue;
    }
    if (!entry.words.some((word) => word.includes(queryWord))) {
      return null;
    }
    score = CONTAINS_SCORE;
  }
  return score;
};

const soundsLike = (
  entry: PickerEntry,
  queryKeys: readonly string[]
): boolean =>
  queryKeys.length > 0 &&
  queryKeys.every((key) => entry.phoneticKeys.includes(key));

/**
 * Typeahead over all persons: every typed word must start (best) or occur
 * in one of the person's names; names that only sound alike follow last.
 */
export const searchPersons = (
  index: readonly PickerEntry[],
  query: string,
  { exclude, limit }: SearchOptions
): SearchResult => {
  const queryWords = wordsOf(query);
  if (queryWords.length === 0) {
    return { hits: [], total: 0 };
  }
  const queryKeys = queryWords
    .filter((word) => word.length >= MIN_PHONETIC_LENGTH)
    .map((word) => colognePhonetic(word))
    .filter(Boolean);
  const phoneticAllowed = queryKeys.length === queryWords.length;
  const buckets: PickerHit[][] = [[], [], []];
  for (const entry of index) {
    if (exclude?.has(entry.id)) {
      continue;
    }
    const score = nameScore(entry, queryWords);
    if (score !== null) {
      buckets[score]?.push({ id: entry.id, match: "name" });
    } else if (phoneticAllowed && soundsLike(entry, queryKeys)) {
      buckets[PHONETIC_SCORE]?.push({ id: entry.id, match: "phonetic" });
    }
  }
  const all = buckets.flat();
  return { hits: all.slice(0, limit), total: all.length };
};

export interface LabelPart {
  text: string;
  hit: boolean;
}

const TOKEN = /[\p{L}\p{N}]+/gu;

/** How much of `token` the typed word covers; 0 when it does not start it. */
const coveredLength = (
  token: string,
  queryWords: readonly string[]
): number => {
  const normalized = normalizeName(token);
  const match = queryWords.find((queryWord) =>
    normalized.startsWith(queryWord)
  );
  if (!match) {
    return 0;
  }
  // Normalising can change lengths (ß → ss); then mark the whole word.
  return normalizeName(token.slice(0, match.length)) === match
    ? match.length
    : token.length;
};

/** Splits `label` so the typed word beginnings can be emphasised. */
export const highlightParts = (label: string, query: string): LabelPart[] => {
  const queryWords = wordsOf(query);
  const parts: LabelPart[] = [];
  const push = (text: string, hit: boolean): void => {
    const last = parts.at(-1);
    if (text === "") {
      return;
    }
    if (last && last.hit === hit) {
      last.text += text;
    } else {
      parts.push({ hit, text });
    }
  };
  let position = 0;
  for (const found of label.matchAll(TOKEN)) {
    const [token] = found;
    const covered = coveredLength(token, queryWords);
    push(label.slice(position, found.index), false);
    push(token.slice(0, covered), true);
    push(token.slice(covered), false);
    position = found.index + token.length;
  }
  push(label.slice(position), false);
  return parts.length > 0 ? parts : [{ hit: false, text: label }];
};
