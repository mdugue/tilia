import { capitalize } from "./dates";
import type { StoryFacts, StoryRef } from "./facts";

/** One sentence and the footnotes that back it. */
export interface StorySentence {
  text: string;
  notes: number[];
}

export const withNumber = (ref: StoryRef): string =>
  ref.number === undefined ? ref.name : `${ref.name} (${ref.number})`;

export const word = (table: readonly string[], value: number): string =>
  table[value] ?? String(value);

export interface Voice {
  /** "er", "sie", or the name where the sex is not known. */
  subject: string;
  /** "ihn" / "sie" / "him" / "her". */
  object: string;
  /** "seinen" / "ihren", "his" / "her". */
  possessive: string;
}

export const join = (...parts: (string | null | undefined | false)[]): string =>
  parts
    .filter(
      (part) =>
        part !== null && part !== undefined && part !== false && part !== ""
    )
    .join(" ");

export const sentence = (
  text: string,
  notes: number[] = []
): StorySentence => ({
  notes,
  text: `${capitalize(text.replaceAll(/\s+/gu, " ").trim())}.`,
});

export type Choose = (kind: string, options: readonly string[]) => string;

/**
 * What a life's opening already said, so the sentences after it leave it
 * out: the age, the children, the years alone, the journey, the work, or
 * that every event happened in one place, or where the life began.
 */
export type Cover =
  | "age"
  | "birthplace"
  | "children"
  | "outlived"
  | "emigration"
  | "occupation"
  | "place";

/** What one telling of a life shares between its paragraphs. */
export interface StoryContext {
  choose: Choose;
  covered: Set<Cover>;
  /** The opening named the person in full; the next sentence need not. */
  named: boolean;
  /** "Der spätere Buchhändler": the work, said with the birth. */
  role: string | null;
  /** The partner whose life in the book tells the marriage and children. */
  toldWith: string | undefined;
  /** No one in the book lived longer. */
  oldest: boolean;
  /** Picks the event of history for this life, spreading them over the book. */
  history: (keys: readonly string[]) => number;
  /** "in Leipzig", "dort" when the place was just named, nothing when the
   * opening said the whole life happened there. */
  at: (place: string | null) => string | null;
}

export interface Teller {
  hook: (facts: StoryFacts, context: StoryContext) => StorySentence | null;
  origin: (facts: StoryFacts, context: StoryContext) => StorySentence[];
  life: (facts: StoryFacts, context: StoryContext) => StorySentence[];
  end: (facts: StoryFacts, context: StoryContext) => StorySentence[];
}

/** Sentences that belong to a year: unions and moves, told in time. */
export interface Timed {
  year: number | null;
  sentences: StorySentence[];
}

/** By year; an undated part stays after the part before it. */
export const inOrder = (timed: readonly Timed[]): StorySentence[] => {
  let last = Number.NEGATIVE_INFINITY;
  return timed
    .map((part) => {
      last = part.year ?? last;
      return { ...part, key: last };
    })
    .toSorted((a, b) => a.key - b.key)
    .flatMap((part) => part.sentences);
};
