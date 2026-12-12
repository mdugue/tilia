import { ARTICLE_DATES } from "../articles";
import type {
  GlossaryFigureId,
  SiteLocale,
  SiteText,
  TermPageId,
} from "../content/types";
import { sameAs, termAnchor } from "../glossary";
import type { Markup } from "../html";
import { html } from "../html";
import { SITE_ORIGIN, WEB_APP_URL } from "../links";
import { pagePath, socialImagePath } from "../routes";
import { termFigure } from "./glossary";
import { glossaryCompanions } from "./glossary-companions";
import { glossaryFigure } from "./glossary-figures";
import { glossaryLinks } from "./glossary-links";
import {
  articleData,
  authorBox,
  breadcrumbData,
  byline,
  explainerSection,
} from "./guides";
import { titled } from "./layout";
import type { PageContent } from "./layout";

/** Drawings of related terms that also lead the page of a term. */
const BORROWED_FIGURES: Readonly<
  Partial<Record<TermPageId, GlossaryFigureId>>
> = { dnaTest: "centimorgan" };

const pageFigure = (
  id: TermPageId,
  text: SiteText,
  locale: SiteLocale
): Markup | null => {
  const borrowed = BORROWED_FIGURES[id];
  return borrowed
    ? glossaryFigure(borrowed, text.glossary.figures[borrowed], locale)
    : termFigure(id, text, locale);
};

/**
 * The page of one term that people search for often: the answer first,
 * the drawing or the tool of the term, then the questions people ask about
 * it. It stands below the lexicon and links back to the term's entry.
 */
export const termPage =
  (id: TermPageId) =>
  (text: SiteText, locale: SiteLocale): PageContent => {
    const page = text.glossary.pages[id];
    const { term, definition, also } = text.glossary.terms[id];
    const url = `${SITE_ORIGIN}${pagePath(locale, id)}`;
    const lexicon = pagePath(locale, "glossary");
    const entry = `${SITE_ORIGIN}${lexicon}#${termAnchor(term)}`;
    return {
      body: html`
        <article class="prose guide term-page">
          <p class="crumb">
            <a href="${pagePath(locale, "guides")}">${text.guides.title}</a>
            <span aria-hidden="true">/</span>
            <a href="${lexicon}">${text.glossary.title}</a>
          </p>
          <h1>${page.title}</h1>
          ${byline(text, locale, ARTICLE_DATES[id])}
          <p class="lead">${page.lead}</p>
          ${pageFigure(id, text, locale)}
          ${glossaryCompanions(id, text, locale, "page")}
          ${page.sections.map((item, index) =>
            explainerSection(item, locale, `${id}-table-${index + 1}`)
          )}
          <p class="related">
            ${text.glossary.labels.entry}
            <a href="${lexicon}#${termAnchor(term)}">${term}</a>
          </p>
          ${glossaryLinks(id, text, locale)}
          <p class="related">
            ${text.glossary.tryIt.text}
            <a href="${WEB_APP_URL}">${text.glossary.tryIt.link}</a>
          </p>
          ${authorBox(text)}
        </article>
      `,
      description: page.description,
      lexicon: true,
      structured: {
        "@context": "https://schema.org",
        "@graph": [
          {
            ...articleData(ARTICLE_DATES[id], locale, {
              description: page.description,
              image: socialImagePath(locale),
              title: page.title,
              url,
            }),
            about: { "@id": entry },
          },
          {
            "@id": entry,
            "@type": "DefinedTerm",
            ...(also ? { alternateName: also.split(", ") } : {}),
            description: definition,
            inDefinedTermSet: `${SITE_ORIGIN}${lexicon}`,
            name: term,
            ...sameAs(id),
            url: entry,
          },
          breadcrumbData([
            {
              name: text.guides.title,
              url: `${SITE_ORIGIN}${pagePath(locale, "guides")}`,
            },
            { name: text.glossary.title, url: `${SITE_ORIGIN}${lexicon}` },
            { name: page.title, url },
          ]),
        ],
      },
      title: titled(page.title),
    };
  };
