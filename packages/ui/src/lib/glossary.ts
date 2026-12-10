// The words of genealogy that the app explains where they stand (`TermHint`).
// Each is a term of the lexicon on urahn.app (`apps/site/src/content/
// glossary-*.ts`, ids `GLOSSARY_IDS`): the hint says in a few sentences what
// the word means in Urahn (`glossary:terms.<id>`, all five languages), the
// lexicon says the rest. `__tests__/glossary.test.ts` holds the two together.

import { WEBSITE_URL } from "./channels";

/**
 * The anchors of each term on the lexicon's pages, which exist in German and
 * English (`termAnchor` in `apps/site/src/glossary.ts`).
 */
export const GLOSSARY_ANCHORS = {
  ahnenschwund: { de: "ahnenschwund", en: "pedigree-collapse" },
  beleg: { de: "beleg", en: "source-citation" },
  fanClub: { de: "fan-club", en: "fan-club" },
  proband: { de: "proband", en: "proband" },
  stiefeltern: { de: "stiefeltern", en: "step-parent" },
  verwandtschaftsgrad: {
    de: "verwandtschaftsgrad",
    en: "degree-of-kinship",
  },
} as const satisfies Record<string, { de: string; en: string }>;

/** A term the app explains; its id is the lexicon's. */
export type GlossaryTerm = keyof typeof GLOSSARY_ANCHORS;

/**
 * Where the lexicon explains a term at length: German in German, the English
 * page for every other language (the addresses of `glossary` in
 * `apps/site/src/routes.ts`).
 */
export const glossaryUrl = (term: GlossaryTerm, locale: string): string => {
  const anchors = GLOSSARY_ANCHORS[term];
  return locale === "de"
    ? `${WEBSITE_URL}lexikon/#${anchors.de}`
    : `${WEBSITE_URL}en/glossary/#${anchors.en}`;
};
