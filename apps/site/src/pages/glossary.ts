import { GLOSSARY_DATES } from "../articles";
import {
  COMPARISON_IDS,
  EXPLAINER_IDS,
  GLOSSARY_FIGURE_IDS,
  GLOSSARY_IDS,
} from "../content/types";
import type {
  ArticleId,
  ComparisonId,
  ExplainerId,
  GlossaryId,
  GlossaryTerm,
  SiteLocale,
  SiteText,
} from "../content/types";
import {
  GLOSSARY_FIGURES,
  GLOSSARY_LINKS,
  termAnchor,
  termLetter,
} from "../glossary";
import { html } from "../html";
import type { Markup } from "../html";
import { kekuleAnswer } from "../kekule";
import { SITE_ORIGIN, WEB_APP_URL } from "../links";
import { pagePath, socialImagePath } from "../routes";
import { glossaryFigure } from "./glossary-figures";
import { articleData, authorBox, byline } from "./guides";
import { titled } from "./layout";
import type { PageContent } from "./layout";

/**
 * The lexicon: every term on one page, from A to Z, each with an anchor of
 * its own, so that a link, a search engine or an AI answer can point to the
 * one entry. Its terms say what a word means first and where it is found
 * in Urahn after that.
 */

interface Entry {
  anchor: string;
  id: GlossaryId;
  term: GlossaryTerm;
}

interface LetterGroup {
  entries: readonly Entry[];
  letter: string;
}

/** The terms in the order of the language, under their first letters. */
const byLetter = (text: SiteText, locale: SiteLocale): LetterGroup[] => {
  const collator = new Intl.Collator(locale);
  const entries = GLOSSARY_IDS.map((id) => {
    const term = text.glossary.terms[id];
    return { anchor: termAnchor(term.term), id, term };
  }).toSorted((a, b) => collator.compare(a.term.term, b.term.term));
  const groups: LetterGroup[] = [];
  for (const entry of entries) {
    const letter = termLetter(entry.term.term);
    const last = groups.at(-1);
    if (last?.letter === letter) {
      groups[groups.length - 1] = {
        entries: [...last.entries, entry],
        letter,
      };
    } else {
      groups.push({ entries: [entry], letter });
    }
  }
  return groups;
};

const letterAnchor = (letter: string): string => `letter-${termAnchor(letter)}`;

const isExplainer = (id: ArticleId): id is ExplainerId =>
  (EXPLAINER_IDS as readonly ArticleId[]).includes(id);
const isComparison = (id: ArticleId): id is ComparisonId =>
  (COMPARISON_IDS as readonly ArticleId[]).includes(id);

/** The title of an article, as its page shows it. */
const articleTitle = (id: ArticleId, text: SiteText): string => {
  if (isExplainer(id)) {
    return text.explainers[id].title;
  }
  if (isComparison(id)) {
    return text.comparisons.items[id].title;
  }
  return text.guides.items[id].title;
};

/** Links to the related terms on the same page. */
const seeAlso = (id: GlossaryId, text: SiteText): Markup | null => {
  const see = GLOSSARY_LINKS[id]?.see ?? [];
  if (see.length === 0) {
    return null;
  }
  return html`<p class="term-see">
    ${text.glossary.labels.see}
    ${see.map((other, index) => {
      const { term } = text.glossary.terms[other];
      return html`${index > 0 ? ", " : ""}<a href="#${termAnchor(term)}"
          >${term}</a
        >`;
    })}
  </p>`;
};

/** The page of the site that explains a term at length. */
const morePage = (
  id: GlossaryId,
  text: SiteText,
  locale: SiteLocale
): Markup | null => {
  const page = GLOSSARY_LINKS[id]?.page;
  if (!page) {
    return null;
  }
  return html`<p class="term-more">
    ${text.glossary.labels.more}
    <a href="${pagePath(locale, page)}">${articleTitle(page, text)}</a>
  </p>`;
};

/** The drawing of a term, if it has one. */
const termFigure = (
  id: GlossaryId,
  text: SiteText,
  locale: SiteLocale
): Markup | null => {
  const figure = GLOSSARY_FIGURE_IDS.find(
    (figureId) => GLOSSARY_FIGURES[figureId] === id
  );
  return figure
    ? glossaryFigure(figure, text.glossary.figures[figure], locale)
    : null;
};

/** The number the calculator starts with: far enough out to need a path. */
const KEKULE_START = 27;

/**
 * Looks up a Kekulé number in the visitor's browser (`client.ts`). The page
 * carries its first answer, so nothing moves when the script takes over;
 * without the script the form stays hidden.
 */
const kekuleCalculator = (text: SiteText, locale: SiteLocale): Markup => {
  const { calculator } = text.glossary;
  const texts = {
    facts: calculator.facts,
    one: calculator.one,
    order: calculator.order,
    result: calculator.result,
    words: calculator.words,
  };
  const [result, facts] = kekuleAnswer(KEKULE_START, texts, locale);
  return html`<form
    class="kekule-calc"
    data-kekule
    data-facts="${texts.facts}"
    data-invalid="${calculator.invalid}"
    data-one="${texts.one}"
    data-order="${texts.order}"
    data-result="${texts.result}"
    data-father="${texts.words.father}"
    data-father-of="${texts.words.fatherOf}"
    data-mother="${texts.words.mother}"
    data-mother-of="${texts.words.motherOf}"
    aria-labelledby="kekule-calc-title"
  >
    <p class="kekule-title" id="kekule-calc-title">${calculator.title}</p>
    <label>
      <span>${calculator.label}</span>
      <input
        id="kekule-input"
        name="kekule"
        type="text"
        inputmode="numeric"
        autocomplete="off"
        maxlength="10"
        value="${KEKULE_START}"
      />
    </label>
    <output for="kekule-input" aria-live="polite">
      <span class="kekule-result">${result}</span>
      <span class="kekule-facts">${facts}</span>
    </output>
  </form>`;
};

/** A note under a definition, led by a word in bold. */
const note = (label: string, value: string | undefined): Markup | null =>
  value
    ? html`<p class="term-note">
        <span class="term-label">${label}</span> ${value}
      </p>`
    : null;

/** The terms with a drawing, as cards at the top of the page. */
const featured = (text: SiteText, locale: SiteLocale): Markup => html`
  <section class="term-cards" aria-labelledby="featured-terms">
    <h2 id="featured-terms">${text.glossary.labels.featured}</h2>
    <ul>
      ${GLOSSARY_FIGURE_IDS.map((figureId) => {
        const { term } = text.glossary.terms[GLOSSARY_FIGURES[figureId]];
        const figure = text.glossary.figures[figureId];
        return html`<li class="term-card">
          ${glossaryFigure(figureId, figure, locale, false)}
          <h3><a href="#${termAnchor(term)}">${term}</a></h3>
          <p>${figure.caption}</p>
        </li>`;
      })}
    </ul>
  </section>
`;

const entry = (item: Entry, text: SiteText, locale: SiteLocale): Markup => {
  const { labels } = text.glossary;
  const { also, definition, example, fact, inUrahn, term } = item.term;
  return html`
    <div class="term" id="${item.anchor}">
      <dt>
        <dfn>${term}</dfn>
        ${
          also
            ? html`<span class="term-also">${labels.also} ${also}</span>`
            : null
        }
      </dt>
      <dd>
        <p>${definition}</p>
        ${termFigure(item.id, text, locale)}
        ${item.id === "kekule" ? kekuleCalculator(text, locale) : null}
        ${note(labels.example, example)} ${note(labels.fact, fact)}
        ${note(labels.inUrahn, inUrahn)} ${morePage(item.id, text, locale)}
        ${seeAlso(item.id, text)}
      </dd>
    </div>
  `;
};

/** The terms as search engines read them: a set of defined terms. */
const termsData = (
  groups: readonly LetterGroup[],
  text: SiteText,
  locale: SiteLocale,
  url: string
): object => ({
  "@id": url,
  "@type": "DefinedTermSet",
  description: text.glossary.description,
  hasDefinedTerm: groups.flatMap((group) =>
    group.entries.map((item) => ({
      "@id": `${url}#${item.anchor}`,
      "@type": "DefinedTerm",
      ...(item.term.also ? { alternateName: item.term.also.split(", ") } : {}),
      description: item.term.definition,
      inDefinedTermSet: url,
      name: item.term.term,
      url: `${url}#${item.anchor}`,
    }))
  ),
  inLanguage: locale,
  name: text.glossary.title,
  url,
});

export const glossaryPage = (
  text: SiteText,
  locale: SiteLocale
): PageContent => {
  const { glossary } = text;
  const url = `${SITE_ORIGIN}${pagePath(locale, "glossary")}`;
  const groups = byLetter(text, locale);
  return {
    body: html`
      <article class="prose glossary">
        <p class="crumb">
          <a href="${pagePath(locale, "guides")}">${text.guides.title}</a>
        </p>
        <h1>${glossary.title}</h1>
        ${byline(text, locale, GLOSSARY_DATES)}
        <p class="lead">${glossary.lead}</p>
        ${featured(text, locale)}
        <nav class="letters" aria-label="${glossary.labels.letters}">
          <ul>
            ${groups.map(
              (group) =>
                html`<li>
                  <a href="#${letterAnchor(group.letter)}">${group.letter}</a>
                </li>`
            )}
          </ul>
        </nav>
        ${groups.map(
          (group) => html`
            <section
              class="letter"
              aria-labelledby="${letterAnchor(group.letter)}"
            >
              <h2 id="${letterAnchor(group.letter)}">${group.letter}</h2>
              <dl class="terms">
                ${group.entries.map((item) => entry(item, text, locale))}
              </dl>
            </section>
          `
        )}
        <p class="related">
          ${glossary.tryIt.text}
          <a href="${WEB_APP_URL}">${glossary.tryIt.link}</a>
        </p>
        ${authorBox(text)}
      </article>
    `,
    description: glossary.description,
    structured: {
      "@context": "https://schema.org",
      "@graph": [
        termsData(groups, text, locale, url),
        {
          ...articleData(GLOSSARY_DATES, locale, {
            description: glossary.description,
            image: socialImagePath(locale),
            title: glossary.title,
            url,
          }),
          about: { "@id": url },
        },
      ],
    },
    title: titled(glossary.title),
  };
};
