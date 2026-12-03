import { describe, expect, test } from "bun:test";

import { SITE_LOCALES } from "../content/types";
import type { SiteLocale } from "../content/types";
import { TEXTS } from "../site";

/**
 * Words and phrases that mark a text as written by a language model, or
 * that say nothing a reader can check. Why each is here and what to write
 * instead: `.claude/skills/writing-site-texts/references/patterns.md`.
 * A pattern matches case-insensitively at the start of a word.
 */
const MACHINE_WORDING: Readonly<Record<SiteLocale, readonly string[]>> = {
  de: [
    "bahnbrechend",
    "darüber hinaus",
    "des weiteren",
    "die antwort ist einfach",
    "dient als",
    "egal ob",
    "eintauch",
    "entscheidend",
    "essenziell",
    "facettenreich",
    "faszinierend",
    "fazit",
    "fungiert als",
    "ganzheitlich",
    "im handumdrehen",
    "in der heutigen",
    "in diesem artikel",
    "innovativ",
    "ins spiel",
    "kinderleicht",
    "kurz gesagt",
    "kurzum",
    "landschaft",
    "lass uns",
    "leistungsstark",
    "letztendlich",
    "maßgeschneidert",
    "mehrwert",
    "mühelos",
    "nahtlos",
    "nicht nur",
    "reise",
    "revolutionär",
    "schatzkiste",
    "spannend",
    "spielt eine",
    "umfassend",
    "unerlässlich",
    "unverzichtbar",
    "vielfältig",
    "wichtig zu beachten",
    "zeugnis",
  ],
  en: [
    "additionally",
    "boast",
    "bolster",
    "crucial",
    "cutting-edge",
    "deep dive",
    "delve",
    "dive in",
    "effortless",
    "elevate",
    "empower",
    "foster",
    "furthermore",
    "hassle-free",
    "i hope this helps",
    "in a nutshell",
    "in short",
    "in today's",
    "it's worth noting",
    "landscape",
    "let's",
    "leverage",
    "meticulous",
    "moreover",
    "navigate",
    "not just",
    "pivotal",
    "plays a",
    "realm",
    "robust",
    "seamless",
    "showcase",
    "tapestry",
    "testament",
    "that's where",
    "underscore",
    "unleash",
    "unlock",
    "utilize",
    "vibrant",
    "whether you're",
  ],
};

/** A dash set off by spaces, the connector models put between clauses. */
const SPACED_DASH = / [–—] /u;

/** Every text of a language with where it stands, e.g. `guides.items.ancestry.lead`. */
const textsOf = (value: unknown, path = ""): [string, string][] => {
  if (typeof value === "string") {
    return [[path, value]];
  }
  if (typeof value === "object" && value !== null) {
    return Object.entries(value).flatMap(([key, item]) =>
      textsOf(item, path === "" ? key : `${path}.${key}`)
    );
  }
  return [];
};

const startOfWord = (pattern: string): RegExp =>
  new RegExp(`(?<![\\p{L}\\p{N}])${pattern.replaceAll(".", "\\.")}`, "iu");

describe("wording", () => {
  for (const locale of SITE_LOCALES) {
    test(`${locale}: no words that sound machine-written`, () => {
      const patterns = MACHINE_WORDING[locale].map((pattern) => ({
        pattern,
        test: startOfWord(pattern),
      }));
      const hits = textsOf(TEXTS[locale]).flatMap(([path, text]) =>
        patterns
          .filter(({ test: matches }) => matches.test(text))
          .map(({ pattern }) => `${path}: „${pattern}“`)
      );
      expect(hits).toEqual([]);
    });

    test(`${locale}: no dash set off by spaces`, () => {
      const hits = textsOf(TEXTS[locale])
        .filter(([, text]) => SPACED_DASH.test(text))
        .map(([path]) => path);
      expect(hits).toEqual([]);
    });
  }
});
