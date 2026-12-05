import type { Locale } from "../locale";
import type { TreeSnapshot } from "../snapshot";
import type { StoryLocale } from "./dates";
import { english } from "./english";
import { collectFacts } from "./facts";
import { german } from "./german";
import type { Choose, StoryContext, StorySentence, Teller } from "./kit";

export type { Happening } from "./facts";
export type { StorySentence } from "./kit";

export interface PersonStory {
  personId: string;
  /** Origin, life, end: each a paragraph of sentences; empty ones left out. */
  paragraphs: StorySentence[][];
  footnotes: string[];
  /** The language the story is written in. */
  locale: StoryLocale;
}

/**
 * Remembers which wording each kind of sentence used last, so two
 * neighbouring lives in a book never open the same way. The choice itself
 * is fixed by the person, so the same book comes out the same every time.
 */
export interface Variety {
  last: Map<string, number>;
  /** How often each event of history was told, to spread them out. */
  history: Map<string, number>;
}

export const createVariety = (): Variety => ({
  history: new Map(),
  last: new Map(),
});

const hash = (text: string): number => {
  let value = 2_166_136_261;
  for (let index = 0; index < text.length; index += 1) {
    value ^= text.codePointAt(index) ?? 0;
    value = Math.imul(value, 16_777_619);
  }
  return Math.abs(value);
};

const pick = (
  variety: Variety,
  personId: string,
  kind: string,
  options: readonly string[]
): string => {
  const count = options.length;
  let index = hash(`${personId}:${kind}`) % count;
  if (count > 1 && variety.last.get(kind) === index) {
    index = (index + 1) % count;
  }
  variety.last.set(kind, index);
  return options[index] ?? "";
};

const TELLERS: Record<StoryLocale, Teller> = { de: german, en: english };

/**
 * The place teller of one life: a place is named once, then "dort" while
 * the story stays there, and not at all when the opening said the whole
 * life happened in it.
 */
const placeTeller = (covered: StoryContext["covered"]) => {
  let last: string | null = null;
  let home: string | null = null;
  return {
    at: (place: string | null): string | null => {
      if (!place || place === home) {
        return null;
      }
      if (place === last) {
        return "dort";
      }
      if (covered.has("place") && last === null) {
        // The opening named this place for the whole life.
        home = place;
        return null;
      }
      last = place;
      return `in ${place}`;
    },
  };
};

const createContext = (
  variety: Variety,
  personId: string,
  choose: Choose,
  options: { toldWith?: string; oldest?: boolean }
): StoryContext => {
  const covered: StoryContext["covered"] = new Set();
  const places = placeTeller(covered);
  return {
    at: places.at,
    choose,
    covered,
    history: (keys) => {
      // The event told least often so far; among equals, the person decides.
      let best = 0;
      let fewest = Number.POSITIVE_INFINITY;
      const start = hash(`${personId}:history`) % Math.max(keys.length, 1);
      for (let step = 0; step < keys.length; step += 1) {
        const index = (start + step) % keys.length;
        const told = variety.history.get(keys[index] ?? "") ?? 0;
        if (told < fewest) {
          best = index;
          fewest = told;
        }
      }
      const key = keys[best] ?? "";
      variety.history.set(key, (variety.history.get(key) ?? 0) + 1);
      return best;
    },
    named: false,
    oldest: options.oldest ?? false,
    role: null,
    toldWith: options.toldWith,
  };
};

export const storyLocaleOf = (locale: Locale): StoryLocale =>
  locale === "de" ? "de" : "en";

/**
 * A person's life as a few paragraphs of prose, built from what the tree
 * knows: no model, only facts, counts that follow from them ("the third of
 * seven children", "aged 67", "outlived him by 14 years") and several
 * wordings per kind of sentence, chosen per person and never the same as
 * the life told just before (`variety`).
 */
export const tellLife = (
  snapshot: TreeSnapshot,
  personId: string,
  options: {
    locale: Locale;
    numberOf?: (personId: string) => number | undefined;
    variety?: Variety;
    /** The partner whose life in the book already tells the marriage. */
    toldWith?: string;
    /** No one in the book lived longer than this person. */
    oldest?: boolean;
  }
): PersonStory => {
  const locale = storyLocaleOf(options.locale);
  const facts = collectFacts(snapshot, personId, locale, options.numberOf);
  const variety = options.variety ?? createVariety();
  const choose: Choose = (kind, choices) =>
    pick(variety, personId, kind, choices);
  const context = createContext(variety, personId, choose, options);
  const teller = TELLERS[locale];
  const hook = teller.hook(facts, context);
  const origin = teller.origin(facts, context);
  const paragraphs = [
    hook ? [hook, ...origin] : origin,
    teller.life(facts, context),
    teller.end(facts, context),
  ].filter((paragraph) => paragraph.length > 0);
  return { footnotes: facts.footnotes, locale, paragraphs, personId };
};
