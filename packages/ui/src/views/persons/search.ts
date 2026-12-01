import { birthOf, deathOf, targetKey } from "@tilia/core";
import type { LifeEvent, TreeSnapshot } from "@tilia/core";

import {
  hasWord,
  hasWordStart,
  proseKey,
  searchWords,
} from "../../lib/highlight";

/** Where a text of a person stands: at one of their events, in a note, in a finding. */
export type TextOrigin =
  | { kind: "event"; eventId: string }
  | { kind: "note" }
  | { kind: "citation" };

/** One text recorded for a person that the register does not show. */
export interface PersonText {
  origin: TextOrigin;
  text: string;
  /** `text` as the search compares it (`proseKey`). */
  key: string;
}

/** What the search needs of a person beyond the names. */
export interface PersonTexts {
  /** Facts first, then notes and findings: the order hits are preferred in. */
  texts: readonly PersonText[];
  /** Search key of what the columns already show besides the name. */
  shownKey: string;
}

const SEPARATOR = ", ";

const present = (parts: readonly (string | null | undefined)[]): string[] =>
  parts.filter((part): part is string => Boolean(part?.trim()));

/** Collects every text of the person; `buildPersonRows` calls it per row. */
export const personTextsOf = (
  snapshot: TreeSnapshot,
  personId: string
): PersonTexts => {
  const facts: PersonText[] = [];
  const remarks: PersonText[] = [];
  const add = (list: PersonText[], origin: TextOrigin, text: string) => {
    if (text.trim()) {
      list.push({ key: proseKey(text), origin, text });
    }
  };
  const addEvidence = (key: ReturnType<typeof targetKey>) => {
    for (const note of snapshot.notesByTarget.get(key) ?? []) {
      add(remarks, { kind: "note" }, note.body);
    }
    for (const link of snapshot.citationLinksByTarget.get(key) ?? []) {
      const citation = snapshot.citations.get(link.citationId);
      for (const text of present([citation?.transcription, citation?.note])) {
        add(remarks, { kind: "citation" }, text);
      }
    }
  };
  const placeName = (event: LifeEvent | undefined): string =>
    (event?.placeId && snapshot.places.get(event.placeId)?.name) || "";

  // Birth and death have their own columns, place included.
  const birth = birthOf(snapshot, personId);
  const death = deathOf(snapshot, personId);
  addEvidence(targetKey("person", personId));
  for (const name of snapshot.namesByPerson.get(personId) ?? []) {
    addEvidence(targetKey("name", name.id));
  }
  for (const participation of snapshot.participationsByPerson.get(personId) ??
    []) {
    const event = snapshot.events.get(participation.eventId);
    if (event && participation.role === "principal") {
      const inColumn = event.id === birth?.id || event.id === death?.id;
      add(
        facts,
        { eventId: event.id, kind: "event" },
        present([
          event.value,
          event.description,
          inColumn ? "" : placeName(event),
        ]).join(SEPARATOR)
      );
      addEvidence(targetKey("event", event.id));
    }
  }
  return {
    shownKey: proseKey(`${placeName(birth)} ${placeName(death)}`),
    texts: [...facts, ...remarks],
  };
};

/** How well a text matches a word: as a whole word, at a word's beginning, inside one. */
const WHOLE = 0;
const START = 1;
const INSIDE = 2;
const LEVELS = 3;

/**
 * How good a hit is; lower ranks come first in the register. A name always
 * beats a text and an event a note; within those a whole word beats the
 * beginning of a word, and that a find inside one. So nothing is left out,
 * and a short search still shows the likely hits first.
 */
export const RANK = {
  nameStart: 0,
  name: 1,
  fact: 2,
  remark: 2 + LEVELS,
} as const;

export interface PersonFind {
  rank: number;
  /** The text to show an excerpt of; `null` when the row explains the hit. */
  text: PersonText | null;
}

interface Searchable extends PersonTexts {
  id: string;
  /** Every name variant, normalised and joined by line breaks. */
  searchText: string;
}

export interface PersonSearch<Row> {
  rows: readonly Row[];
  /** By person id, for every hit that is not simply a name beginning. */
  finds: ReadonlyMap<string, PersonFind>;
}

const NO_FINDS: ReadonlyMap<string, PersonFind> = new Map();
const LINE_BREAK = "\n";

/** `null` when the text does not contain the word at all. */
const levelOf = (key: string, word: string): number | null => {
  if (hasWord(key, word)) {
    return WHOLE;
  }
  if (hasWordStart(key, word)) {
    return START;
  }
  return key.includes(word) ? INSIDE : null;
};

interface TextMatch {
  text: PersonText;
  /** How many of the words the text contains. */
  words: number;
  /** The weakest of those matches. */
  level: number;
}

const matchOf = (
  text: PersonText,
  words: readonly string[]
): TextMatch | null => {
  let found = 0;
  let level = WHOLE;
  for (const word of words) {
    const wordLevel = levelOf(text.key, word);
    if (wordLevel !== null) {
      found += 1;
      level = Math.max(level, wordLevel);
    }
  }
  return found > 0 ? { level, text, words: found } : null;
};

/** The text that explains most of the words, and those best. */
const bestText = (
  texts: readonly PersonText[],
  words: readonly string[]
): TextMatch | null => {
  let best: TextMatch | null = null;
  for (const text of texts) {
    const match = matchOf(text, words);
    // Earlier texts win a tie: facts stand before notes and findings.
    const better =
      match &&
      (!best ||
        match.words > best.words ||
        (match.words === best.words && match.level < best.level));
    if (better) {
      best = match;
    }
  }
  return best;
};

const textRank = (found: TextMatch | null): number => {
  if (!found) {
    // Only a place the columns show.
    return RANK.fact;
  }
  const base = found.text.origin.kind === "event" ? RANK.fact : RANK.remark;
  return base + found.level;
};

const findIn = (
  row: Searchable,
  words: readonly string[]
): PersonFind | null => {
  const names = ` ${row.searchText.replaceAll(LINE_BREAK, " ")}`;
  const beyondNames = words.filter((word) => !names.includes(word));
  if (beyondNames.length === 0) {
    const starts = words.every((word) => hasWordStart(names, word));
    return { rank: starts ? RANK.nameStart : RANK.name, text: null };
  }
  const inText = (word: string): boolean =>
    row.shownKey.includes(word) ||
    row.texts.some((text) => text.key.includes(word));
  if (!beyondNames.every(inText)) {
    return null;
  }
  const found = bestText(row.texts, beyondNames);
  return { rank: textRank(found), text: found?.text ?? null };
};

/**
 * The free-text search of the register. Every word of the query must be
 * found somewhere in a name of the person or in their events, notes and
 * findings; how good a hit is decides its place (`RANK`). Other spellings are offered next to the
 * search box (`spellingVariants`), never mixed in silently.
 */
export const searchPersonRows = <Row extends Searchable>(
  rows: readonly Row[],
  query: string
): PersonSearch<Row> => {
  const words = searchWords(query);
  if (words.length === 0) {
    return { finds: NO_FINDS, rows };
  }
  const found: Row[] = [];
  const finds = new Map<string, PersonFind>();
  for (const row of rows) {
    const find = findIn(row, words);
    if (find) {
      found.push(row);
      if (find.rank !== RANK.nameStart) {
        finds.set(row.id, find);
      }
    }
  }
  return { finds, rows: found };
};
