import type { Locale } from "../locale";
import type { TreeSnapshot } from "../snapshot";
import type { StoryLocale } from "./dates";
import { english } from "./english";
import { collectFacts } from "./facts";
import { german } from "./german";
import { forgetChoices, noteChoice } from "./kit";
import type {
  Choose,
  StoryChoice,
  StoryContext,
  StorySentence,
  Teller,
} from "./kit";

export type { Happening } from "./facts";
export type { StoryChoice, StorySentence } from "./kit";

/** The three paragraphs of a life: where it began, what it held, its end. */
export type StoryPart = "origin" | "life" | "end";

/**
 * What the reader changed about one life: another wording for a sentence,
 * sentences left out, a paragraph written in their own words.
 */
export interface StoryAdjustments {
  /** Wording index per choice key (`birth`, `marriage#2`). */
  picks?: Readonly<Record<string, number>>;
  /** Keys of the sentences left out. */
  hidden?: readonly string[];
  /** Own text in place of a paragraph. */
  own?: Readonly<Partial<Record<StoryPart, string>>>;
}

/** How the whole book tells its lives. */
export interface StoryStyle {
  /** Only the facts: no opening that sets a life apart, no history. */
  plain?: boolean;
  /** Set lives against the history they lived through (most of them). */
  history?: boolean;
}

export interface PersonStory {
  personId: string;
  /** Origin, life, end: each a paragraph of sentences; empty ones left out. */
  paragraphs: StorySentence[][];
  /** Which part each paragraph is. */
  parts: StoryPart[];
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
  count: number
): number => {
  let index = hash(`${personId}:${kind}`) % count;
  if (count > 1 && variety.last.get(kind) === index) {
    index = (index + 1) % count;
  }
  return index;
};

/**
 * The chooser of one life: the reader's pick where there is one, else the
 * wording the person and the life before decide. Each choice is noted for
 * the sentence it goes into.
 */
const chooserFor = (
  variety: Variety,
  personId: string,
  picks: StoryAdjustments["picks"]
): Choose => {
  const seen = new Map<string, number>();
  return (kind, options) => {
    const count = options.length;
    const nth = (seen.get(kind) ?? 0) + 1;
    seen.set(kind, nth);
    const key = nth === 1 ? kind : `${kind}#${nth}`;
    const picked = picks?.[key];
    const index =
      picked !== undefined && picked < count
        ? picked
        : pick(variety, personId, kind, count);
    variety.last.set(kind, index);
    if (count > 1) {
      noteChoice({ count, index, key });
    }
    return options[index] ?? "";
  };
};

/**
 * The next wording of a sentence: its choices counted up like the digits
 * of a number, the last one fastest, so every combination comes in turn.
 * Returns the picks to keep, or null when the sentence has only one form.
 */
export const nextWording = (
  choices: readonly StoryChoice[] | undefined
): Record<string, number> | null => {
  if (!choices || choices.length === 0) {
    return null;
  }
  const picks: Record<string, number> = {};
  let carry = true;
  for (let at = choices.length - 1; at >= 0; at -= 1) {
    const choice = choices[at];
    if (!choice) {
      continue;
    }
    const index: number = carry
      ? (choice.index + 1) % choice.count
      : choice.index;
    carry &&= index === 0;
    picks[choice.key] = index;
  }
  return picks;
};

const HISTORY_SHARE = 3;

/** Gives every sentence a key and marks the ones the reader left out. */
const keyed = (
  paragraph: StorySentence[],
  part: StoryPart,
  hidden: ReadonlySet<string>,
  used: Map<string, number>
): StorySentence[] =>
  paragraph.map((told) => {
    const base = told.choices?.[0]?.key ?? `${part}:${told.text.slice(0, 24)}`;
    const nth = (used.get(base) ?? 0) + 1;
    used.set(base, nth);
    const key = nth === 1 ? base : `${base}~${nth}`;
    return hidden.has(key) ? { ...told, hidden: true, key } : { ...told, key };
  });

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
  options: { toldWith?: string; oldest?: boolean; style?: StoryStyle }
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
    withHistory:
      !options.style?.plain &&
      options.style?.history !== false &&
      hash(`${personId}:history-told`) % HISTORY_SHARE !== 1,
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
    style?: StoryStyle;
    adjustments?: StoryAdjustments;
  }
): PersonStory => {
  const locale = storyLocaleOf(options.locale);
  const facts = collectFacts(snapshot, personId, locale, options.numberOf);
  const variety = options.variety ?? createVariety();
  const { adjustments = {} } = options;
  const choose = chooserFor(variety, personId, adjustments.picks);
  const context = createContext(variety, personId, choose, options);
  const teller = TELLERS[locale];
  forgetChoices();
  const hook = options.style?.plain ? null : teller.hook(facts, context);
  const told: Record<StoryPart, StorySentence[]> = {
    origin: teller.origin(facts, context),
    // oxlint-disable-next-line sort-keys -- the order a life is told in
    life: teller.life(facts, context),
    end: teller.end(facts, context),
  };
  if (hook) {
    told.origin.unshift(hook);
  }
  const hidden = new Set(adjustments.hidden);
  const used = new Map<string, number>();
  const paragraphs: StorySentence[][] = [];
  const parts: StoryPart[] = [];
  for (const part of ["origin", "life", "end"] as const) {
    const own = adjustments.own?.[part]?.trim();
    const paragraph = own
      ? [{ key: `own:${part}`, notes: [], own: true, text: own }]
      : keyed(told[part], part, hidden, used);
    if (paragraph.length > 0) {
      paragraphs.push(paragraph);
      parts.push(part);
    }
  }
  return { footnotes: facts.footnotes, locale, paragraphs, parts, personId };
};
