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

/**
 * How good a hit is; lower ranks come first in the register. A name always
 * beats a text, an event a note, and a whole word the beginning of one, so
 * a short search may find a lot and still shows the likely hits first.
 */
export const RANK = {
  nameStart: 0,
  name: 1,
  fact: 2,
  factStart: 3,
  remark: 4,
  remarkStart: 5,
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

const count = (
  words: readonly string[],
  test: (word: string) => boolean
): number => words.filter(test).length;

/** The text that explains most of the words, whole words before beginnings. */
const bestText = (
  texts: readonly PersonText[],
  words: readonly string[]
): { text: PersonText; whole: boolean } | null => {
  let best: { text: PersonText; score: number; whole: boolean } | null = null;
  for (const text of texts) {
    const starts = count(words, (word) => hasWordStart(text.key, word));
    const whole = count(words, (word) => hasWord(text.key, word));
    // Earlier texts win a tie: facts stand before notes and findings.
    const score = starts * (words.length + 1) + whole;
    if (starts > 0 && score > (best?.score ?? 0)) {
      best = { score, text, whole: whole === starts };
    }
  }
  return best;
};

const textRank = (found: ReturnType<typeof bestText>): number => {
  if (!found) {
    // Only a place the columns show.
    return RANK.fact;
  }
  if (found.text.origin.kind === "event") {
    return found.whole ? RANK.fact : RANK.factStart;
  }
  return found.whole ? RANK.remark : RANK.remarkStart;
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
    hasWordStart(row.shownKey, word) ||
    row.texts.some((text) => hasWordStart(text.key, word));
  if (!beyondNames.every(inText)) {
    return null;
  }
  const found = bestText(row.texts, beyondNames);
  return { rank: textRank(found), text: found?.text ?? null };
};

/**
 * The free-text search of the register. Every word of the query must be
 * found: anywhere in a name of the person, or at the beginning of a word in
 * their events, notes and findings. Other spellings are offered next to the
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
