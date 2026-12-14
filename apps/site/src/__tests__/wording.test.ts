import { describe, expect, test } from "bun:test";

import { STORIES } from "../content/stories";
import { SITE_LOCALES } from "../content/types";
import type { SiteLocale } from "../content/types";
import { TEXTS } from "../site";
import { storyTexts } from "../stories";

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
    "egal wie",
    "eintauch",
    "entscheidend",
    "essenziell",
    "facettenreich",
    "faszinierend",
    "fazit",
    "auskomm",
    "fungiert als",
    "ganz ohne",
    "ganzheitlich",
    "im handumdrehen",
    "in der heutigen",
    "in diesem artikel",
    "hingehör",
    "hinlegst",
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
    "steht jetzt",
    "trotzdem nicht",
    "umfassend",
    "unerlässlich",
    "unverzichtbar",
    "vielfältig",
    "wichtig zu beachten",
    "zeugnis",
  ],
  en: [
    "additionally",
    "all the same",
    "at no cost at all",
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
    "however large",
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
    "stays as it was",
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
  es: [
    "además,",
    "adéntrate",
    "aprovecha al máximo",
    "cabe destacar",
    "crucial",
    "descubre el poder",
    "en definitiva",
    "en el mundo actual",
    "en resumen",
    "es importante tener en cuenta",
    "fascinante",
    "innovador",
    "juega un papel",
    "no solo",
    "panorama",
    "potencia",
    "revolucionari",
    "sin complicaciones",
    "sin esfuerzo",
    "sumérgete",
    "testimonio",
    "vibrante",
    "viaje",
  ],
  fr: [
    "crucial",
    "dans le monde d'aujourd'hui",
    "de plus,",
    "découvrez la puissance",
    "en outre",
    "en résumé",
    "en somme",
    "fascinant",
    "il est important de noter",
    "incontournable",
    "innovant",
    "joue un rôle",
    "n'hésitez pas",
    "non seulement",
    "paysage",
    "plongez",
    "révolutionn",
    "sans accroc",
    "sans effort",
    "témoignage",
    "voyage",
  ],
  pt: [
    "além disso",
    "crucial",
    "descubra o poder",
    "desempenha um papel",
    "é importante notar",
    "em resumo",
    "fascinante",
    "inovador",
    "jornada",
    "mergulh",
    "no mundo de hoje",
    "não apenas",
    "não só",
    "panorama",
    "potencializ",
    "revolucion",
    "sem esforço",
    "testemunho",
    "vale ressaltar",
  ],
};

/**
 * A colon that leads into a clause instead of a list, a label or a quote:
 * "Neutral bin ich nicht: Ich entwickle …". Models use it to stage a point.
 */
const COLON_INTO_CLAUSE: Readonly<Record<SiteLocale, RegExp>> = {
  de: /: (?:Ich|Du|Er|Es|Wir|Ihr|Das|Dies|Dort|Dann|So|Zu|Mit|Wer|Was|Man)\b/u,
  en: /: (?:I|you|we|it|there|that|this|so|then|for)\b/u,
  es: /: (?:Yo|Tú|Nosotros|Eso|Esto|Así|Entonces|Para)\b/u,
  fr: /\s?: (?:Je|Vous|Nous|Cela|Ça|Ainsi|Alors|Pour)\b/u,
  pt: /: (?:Eu|Você|Nós|Isso|Isto|Assim|Então|Para)\b/u,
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

/** The texts of a language: the site's and those of the stories of the versions. */
const allTextsOf = (locale: SiteLocale): [string, string][] => [
  ...textsOf(TEXTS[locale]),
  ...STORIES.flatMap((story) =>
    storyTexts(story).map(({ path, told }): [string, string] => [
      `stories.${story.version}.${path}`,
      told[locale],
    ])
  ),
];

const startOfWord = (pattern: string): RegExp =>
  new RegExp(`(?<![\\p{L}\\p{N}])${pattern.replaceAll(".", "\\.")}`, "iu");

describe("wording", () => {
  for (const locale of SITE_LOCALES) {
    test(`${locale}: no words that sound machine-written`, () => {
      const patterns = MACHINE_WORDING[locale].map((pattern) => ({
        pattern,
        test: startOfWord(pattern),
      }));
      const hits = allTextsOf(locale).flatMap(([path, text]) =>
        patterns
          .filter(({ test: matches }) => matches.test(text))
          .map(({ pattern }) => `${path}: „${pattern}“`)
      );
      expect(hits).toEqual([]);
    });

    test(`${locale}: no colon that stages a clause`, () => {
      const hits = allTextsOf(locale)
        .filter(([, text]) => COLON_INTO_CLAUSE[locale].test(text))
        .map(([path, text]) => `${path}: ${text}`);
      expect(hits).toEqual([]);
    });

    test(`${locale}: no dash set off by spaces`, () => {
      const hits = allTextsOf(locale)
        .filter(([, text]) => SPACED_DASH.test(text))
        .map(([path]) => path);
      expect(hits).toEqual([]);
    });
  }
});
