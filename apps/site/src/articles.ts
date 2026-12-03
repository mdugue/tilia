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

/**
 * Days as `YYYY-MM-DD`. Move `modified` only when facts or steps change,
 * never to make a page look fresh.
 */
export const ARTICLE_DATES: Readonly<Record<ArticleId, ArticleDates>> = {
  ahnentafel: { modified: "2026-12-03", published: "2026-12-03" },
  ancestry: { modified: "2026-12-03", published: "2026-12-03" },
  compareLocal: { modified: "2026-12-03", published: "2026-12-03" },
  compareOnline: { modified: "2026-12-03", published: "2026-12-03" },
  kinshipTerms: { modified: "2026-12-03", published: "2026-12-03" },
  myHeritage: { modified: "2026-12-03", published: "2026-12-03" },
  openGedcom: { modified: "2026-12-03", published: "2026-12-03" },
  startResearch: { modified: "2026-12-03", published: "2026-12-03" },
  viewGedcom: { modified: "2026-12-03", published: "2026-12-03" },
};
