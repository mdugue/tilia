// The words of genealogy that the app explains where they stand (`TermHint`).
// Each is a term of the lexicon on urahn.app (`apps/site/src/content/
// glossary-*.ts`, ids `GLOSSARY_IDS`): the hint says in a few sentences what
// the word means in Urahn (`glossary:terms.<id>`, all five languages), the
// lexicon says the rest. `__tests__/glossary.test.ts` holds the two together.

import type { Locale } from "@urahn/core";

import { websiteUrl } from "./channels";

/**
 * The anchor of each term on the lexicon's page in each language
 * (`termAnchor` in `apps/site/src/glossary.ts`).
 */
export const GLOSSARY_ANCHORS = {
  ahnenschwund: {
    de: "ahnenschwund",
    en: "pedigree-collapse",
    es: "implexo",
    fr: "implexe",
    pt: "implexo",
  },
  beleg: {
    de: "beleg",
    en: "source-citation",
    es: "cita-de-fuente",
    fr: "citation-de-source",
    pt: "citacao-de-fonte",
  },
  fanClub: {
    de: "fan-club",
    en: "fan-club",
    es: "metodo-fan",
    fr: "fan-club",
    pt: "clube-fan",
  },
  proband: {
    de: "proband",
    en: "proband",
    es: "probando",
    fr: "de-cujus",
    pt: "probando",
  },
  stiefeltern: {
    de: "stiefeltern",
    en: "step-parent",
    es: "padrastro",
    fr: "beaux-parents",
    pt: "padrasto",
  },
  verwandtschaftsgrad: {
    de: "verwandtschaftsgrad",
    en: "degree-of-kinship",
    es: "grado-de-parentesco",
    fr: "degre-de-parente",
    pt: "grau-de-parentesco",
  },
} as const satisfies Record<string, Record<Locale, string>>;

/** A term the app explains; its id is the lexicon's. */
export type GlossaryTerm = keyof typeof GLOSSARY_ANCHORS;

/** Where the lexicon explains a term at length, in the app's language. */
export const glossaryUrl = (term: GlossaryTerm, locale: Locale): string =>
  `${websiteUrl("glossary", locale)}#${GLOSSARY_ANCHORS[term][locale]}`;
