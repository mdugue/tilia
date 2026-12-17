import { colognePhonetic, sortedPersons } from "@urahn/core";
import type { TreeSnapshot } from "@urahn/core";

import { searchWords } from "../../lib/search";
import { namePartsWithForms } from "../../lib/search-texts";
import { namesFromText, withoutBornMarker } from "./create";

export interface PickerEntry {
  id: string;
  /** Normalised words of every name variant (given, call name, surname …). */
  words: readonly string[];
  /** Cologne phonetic keys of all given names and surnames. */
  phoneticKeys: readonly string[];
  /**
   * Each whole name as its sorted words: given names and surname, and the
   * call name with the surname. A query with exactly these words names the
   * person; "Maria Schröder" does not name Maria Caroline Schröder.
   */
  wholeNames: readonly string[];
}

export type PickerMatch = "name" | "phonetic";

export interface PickerHit {
  id: string;
  match: PickerMatch;
  /** The query is one of the person's whole names, word for word. */
  exact: boolean;
}

export interface PickerOptions {
  exclude?: ReadonlySet<string>;
  limit: number;
}

export interface PickerResult {
  hits: PickerHit[];
  /** All matches, including those cut off by `limit`. */
  total: number;
}

const PREFIX_SCORE = 0;
const CONTAINS_SCORE = 1;
const PHONETIC_SCORE = 2;
const MIN_PHONETIC_LENGTH = 3;

/** Words in a fixed order, so "Wolf, Sabine" is the same as "Sabine Wolf". */
const wholeName = (parts: readonly (string | null | undefined)[]): string =>
  parts
    .flatMap((part) => searchWords(part ?? ""))
    .toSorted()
    .join(" ");

/** One entry per person in display order, so equal scores stay sorted. */
export const buildPickerIndex = (
  snapshot: TreeSnapshot,
  locale: string
): PickerEntry[] =>
  sortedPersons(snapshot, locale).map((person) => {
    const words = new Set<string>();
    const keys = new Set<string>();
    const whole = new Set<string>();
    for (const name of snapshot.namesByPerson.get(person.id) ?? []) {
      const surname = [name.surnamePrefix, name.surname];
      whole.add(wholeName([name.given, ...surname]));
      if (name.callName) {
        whole.add(wholeName([name.callName, ...surname]));
      }
      for (const form of name.forms ?? []) {
        whole.add(wholeName([form.given, form.surnamePrefix, form.surname]));
      }
      for (const part of namePartsWithForms(name).flat()) {
        for (const word of searchWords(part ?? "")) {
          words.add(word);
        }
      }
      for (const key of [name.cologneSurname, name.cologneGiven]) {
        if (key) {
          keys.add(key);
        }
      }
    }
    whole.delete("");
    return {
      id: person.id,
      phoneticKeys: [...keys],
      wholeNames: [...whole],
      words: [...words],
    };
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

/** The best rank any of the word lists reaches, `null` if none matches. */
const bestScore = (
  entry: PickerEntry,
  lists: readonly (readonly string[])[]
): number | null => {
  let best: number | null = null;
  for (const words of lists) {
    const score = nameScore(entry, words);
    if (score !== null && (best === null || score < best)) {
      best = score;
    }
  }
  return best;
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
  { exclude, limit }: PickerOptions
): PickerResult => {
  // "Maria Schröder geb. Müller" looks for Maria by either name or both,
  // and names her exactly when either name is hers as a whole.
  const queryWords = searchWords(withoutBornMarker(query));
  const names = namesFromText(query);
  const nameWords =
    names.length > 1
      ? names.map((name) => searchWords(`${name.given ?? ""} ${name.surname}`))
      : [];
  if (queryWords.length === 0) {
    return { hits: [], total: 0 };
  }
  const queryKeys = queryWords
    .filter((word) => word.length >= MIN_PHONETIC_LENGTH)
    .map((word) => colognePhonetic(word))
    .filter(Boolean);
  const phoneticAllowed = queryKeys.length === queryWords.length;
  const typedNames = names.map((name) => wholeName([name.given, name.surname]));
  const buckets: PickerHit[][] = [[], [], []];
  for (const entry of index) {
    if (exclude?.has(entry.id)) {
      continue;
    }
    const score = bestScore(entry, [queryWords, ...nameWords]);
    if (score !== null) {
      buckets[score]?.push({
        exact: typedNames.some((name) => entry.wholeNames.includes(name)),
        id: entry.id,
        match: "name",
      });
    } else if (phoneticAllowed && soundsLike(entry, queryKeys)) {
      buckets[PHONETIC_SCORE]?.push({
        exact: false,
        id: entry.id,
        match: "phonetic",
      });
    }
  }
  // A person whose whole name was typed leads their rank, so the list,
  // however long, shows the one Enter takes.
  const all = buckets.flatMap((bucket) => [
    ...bucket.filter((hit) => hit.exact),
    ...bucket.filter((hit) => !hit.exact),
  ]);
  return { hits: all.slice(0, limit), total: all.length };
};

/**
 * The entry Enter takes for what was typed, before an arrow key or the
 * pointer chooses: the one person whose whole name it is; nothing when
 * several have that name, so Enter cannot pick one of them by chance;
 * else a new person of that name where `create` is offered, never someone
 * whose name only begins the same. Without `create`, the best match.
 */
export const preferredEntry = (
  hits: readonly PickerHit[],
  create?: string
): string | null => {
  const exact = hits.filter((hit) => hit.exact);
  if (exact.length > 0) {
    return exact.length === 1 ? (exact[0]?.id ?? null) : null;
  }
  if (create !== undefined) {
    return create;
  }
  return hits[0]?.id ?? null;
};
