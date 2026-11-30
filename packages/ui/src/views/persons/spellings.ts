import { colognePhonetic, normalizeName } from "@tilia/core";
import type { TreeSnapshot } from "@tilia/core";

/** Another way a searched name is written in this tree. */
export interface SpellingVariant {
  /** The name as recorded, e.g. "Mayer". */
  spelling: string;
  /** How many persons carry it. */
  count: number;
  /** The query with the searched word swapped for this spelling. */
  query: string;
}

const MIN_WORD_LENGTH = 3;
const MAX_VARIANTS = 4;

/**
 * Names in the tree that sound like a word of the query but are written
 * differently (Cologne phonetics): "Meier" offers "Mayer" and "Meyr". The
 * search itself stays literal; the variants are one press away.
 */
export const spellingVariants = (
  snapshot: TreeSnapshot,
  query: string
): SpellingVariant[] => {
  const words = normalizeName(query).split(" ").filter(Boolean);
  const keys = new Map<string, string>();
  for (const word of words) {
    const key = word.length >= MIN_WORD_LENGTH ? colognePhonetic(word) : "";
    if (key !== "" && !keys.has(key)) {
      keys.set(key, word);
    }
  }
  if (keys.size === 0) {
    return [];
  }
  const found = new Map<string, { word: string; persons: Set<string> }>();
  for (const [personId, names] of snapshot.namesByPerson) {
    for (const name of names) {
      for (const [text, key] of [
        [name.surname, name.cologneSurname],
        [name.given, name.cologneGiven],
      ]) {
        const word = key ? keys.get(key) : undefined;
        if (text && word && !normalizeName(text).includes(word)) {
          const entry = found.get(text) ?? { persons: new Set(), word };
          entry.persons.add(personId);
          found.set(text, entry);
        }
      }
    }
  }
  return [...found]
    .map(([spelling, { word, persons }]) => ({
      count: persons.size,
      query: words
        .map((other) => (other === word ? spelling : other))
        .join(" "),
      spelling,
    }))
    .toSorted(
      (a, b) => b.count - a.count || a.spelling.localeCompare(b.spelling)
    )
    .slice(0, MAX_VARIANTS);
};
