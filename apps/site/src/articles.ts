import type { ArticleId } from "./content/types";
import { OPERATOR } from "./operator";

/** Who writes the guides and comparisons. */
export const AUTHOR = {
  name: OPERATOR.name,
  /** 192 × 192, shown at 40 and 72 pixels. */
  photo: "/manuel-dugue.webp",
  /** Other profiles of the same person, for search engines. */
  sameAs: ["https://github.com/mdugue"],
  url: "https://manuel.fyi/",
} as const;

/** When a page first appeared and when its content last changed. */
export interface ArticleDates {
  modified: string;
  published: string;
}

/** The pages of single terms of the lexicon all appeared with it. */
const TERM_PAGE_DATES: ArticleDates = {
  modified: "2026-12-10",
  published: "2026-12-10",
};

/**
 * Days as `YYYY-MM-DD`. Move `modified` only when facts or steps change,
 * never to make a page look fresh.
 */
export const ARTICLE_DATES: Readonly<Record<ArticleId, ArticleDates>> = {
  ahnenblattMac: { modified: "2026-12-09", published: "2026-12-09" },
  ahnentafel: { modified: "2026-12-03", published: "2026-11-25" },
  ancestry: { modified: "2026-12-03", published: "2026-10-08" },
  compareLocal: { modified: "2026-12-03", published: "2026-09-29" },
  compareOnline: { modified: "2026-12-03", published: "2026-11-10" },
  kinshipTerms: { modified: "2026-12-03", published: "2026-11-18" },
  macFamilyTreeWindows: { modified: "2026-12-09", published: "2026-12-09" },
  myHeritage: { modified: "2026-12-03", published: "2026-10-21" },
  openGedcom: { modified: "2026-12-06", published: "2026-09-14" },
  startResearch: { modified: "2026-12-03", published: "2026-12-03" },
  viewGedcom: { modified: "2026-12-06", published: "2026-10-30" },
  ahnenpass: TERM_PAGE_DATES,
  dnaTest: TERM_PAGE_DATES,
  familienstammbuch: TERM_PAGE_DATES,
  kalender: TERM_PAGE_DATES,
  kirchenbuch: TERM_PAGE_DATES,
  kurrent: TERM_PAGE_DATES,
  ortsfamilienbuch: TERM_PAGE_DATES,
  passagierliste: TERM_PAGE_DATES,
  personenstandsregister: TERM_PAGE_DATES,
  stammbaum: TERM_PAGE_DATES,
  toterPunkt: TERM_PAGE_DATES,
  volkszaehlung: TERM_PAGE_DATES,
};

/** The lexicon of genealogical terms, signed like an article. */
export const GLOSSARY_DATES: ArticleDates = {
  modified: "2026-12-10",
  published: "2026-12-10",
};
