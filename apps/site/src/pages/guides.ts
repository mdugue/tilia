import { ARTICLE_DATES, AUTHOR } from "../articles";
import { COMPARISON_IDS, GUIDE_IDS } from "../content/types";
import type {
  ArticleId,
  ComparedProgram,
  Comparison,
  ComparisonId,
  Guide,
  GuideId,
  LegalSection,
  SiteLocale,
  SiteText,
} from "../content/types";
import { html } from "../html";
import type { Markup } from "../html";
import { SITE_ORIGIN } from "../links";
import { OPERATOR } from "../operator";
import { pagePath } from "../routes";
import { titled } from "./layout";
import type { PageContent } from "./layout";
import { figure, shotUrl } from "./shot";

/**
 * Guides and comparisons answer questions that do not ask for Urahn. Each
 * text is written so that a sentence can be quoted on its own: the answer
 * first, then the steps, one fact per sentence. They are signed and dated,
 * because a reader and a search engine both want to know who says so and
 * since when.
 */

/** The guide that a guide ending with a file leads on to. */
const OPENS_THE_FILE: GuideId = "openGedcom";

/** Where the box about the author stands, for the link in the byline. */
const AUTHOR_ANCHOR = "autor";

/** Each comparison leads to the other one. */
const OTHER_COMPARISON: Readonly<Record<ComparisonId, ComparisonId>> = {
  compareLocal: "compareOnline",
  compareOnline: "compareLocal",
};

const DATE_LOCALES: Readonly<Record<SiteLocale, string>> = {
  de: "de-DE",
  en: "en-GB",
};

const longDate = (day: string, locale: SiteLocale): string =>
  new Intl.DateTimeFormat(DATE_LOCALES[locale], {
    dateStyle: "long",
    timeZone: "UTC",
  }).format(new Date(`${day}T00:00:00Z`));

const section = (item: LegalSection): Markup => html`
  <h2>${item.title}</h2>
  ${item.paragraphs.map((paragraph) => html`<p>${paragraph}</p>`)}
`;

/** Who wrote the page and when it last changed, under the title. */
const byline = (text: SiteText, locale: SiteLocale, id: ArticleId): Markup => {
  const { modified } = ARTICLE_DATES[id];
  return html`
    <div class="byline">
      <img
        class="avatar"
        src="${AUTHOR.photo}"
        width="40"
        height="40"
        alt=""
        decoding="async"
      />
      <p>
        ${text.byline.by}
        <a href="#${AUTHOR_ANCHOR}" rel="author">${AUTHOR.name}</a><br />
        <span class="muted"
          >${text.byline.updated}
          <time datetime="${modified}"
            >${longDate(modified, locale)}</time
          ></span
        >
      </p>
    </div>
  `;
};

/** The author at the end of the page, with a way to write. */
const authorBox = (text: SiteText): Markup => html`
  <aside class="author" id="${AUTHOR_ANCHOR}" aria-labelledby="author-title">
    <img
      class="avatar"
      src="${AUTHOR.photo}"
      width="72"
      height="72"
      alt="${AUTHOR.name}"
      loading="lazy"
      decoding="async"
    />
    <div>
      <h2 id="author-title">${text.byline.title}</h2>
      <p>${text.byline.about}</p>
      <p class="author-links">
        <a href="${AUTHOR.url}" rel="author">${text.byline.home}</a>
        <a href="mailto:${OPERATOR.email}">${text.byline.mail}</a>
      </p>
    </div>
  </aside>
`;

/** The page as an article: who wrote it, when, and what it is about. */
const articleData = (
  id: ArticleId,
  locale: SiteLocale,
  page: { description: string; image: string; title: string; url: string }
): object => ({
  "@type": "Article",
  author: {
    "@type": "Person",
    image: `${SITE_ORIGIN}${AUTHOR.photo}`,
    name: AUTHOR.name,
    sameAs: AUTHOR.sameAs,
    url: AUTHOR.url,
  },
  dateModified: ARTICLE_DATES[id].modified,
  datePublished: ARTICLE_DATES[id].published,
  description: page.description,
  headline: page.title,
  image: `${SITE_ORIGIN}${page.image}`,
  inLanguage: locale,
  mainEntityOfPage: page.url,
  publisher: { "@type": "Organization", name: "Urahn", url: SITE_ORIGIN },
});

/** The labels to click on another site, one after the other. */
const clickPath = (labels: readonly string[], name: string): Markup => html`
  <ol class="path" aria-label="${name}">
    ${labels.map((label) => html`<li><span>${label}</span></li>`)}
  </ol>
`;

/** The steps of a guide, as search engines read them. */
const stepsData = (guide: Guide): object => ({
  "@type": "HowTo",
  name: guide.title,
  step: guide.steps.map((step, index) => ({
    "@type": "HowToStep",
    name: step.title,
    position: index + 1,
    text: step.text,
  })),
});

/** What follows a guide that ends with a file in hand. */
const next = (text: SiteText, locale: SiteLocale): Markup => html`
  <h2>${text.guides.next.title}</h2>
  <p>${text.guides.next.text}</p>
  ${figure(text.guides.next.figure, locale)}
  <p>
    <a href="${pagePath(locale, OPENS_THE_FILE)}">${text.guides.next.link}</a>
  </p>
`;

export const guidePage =
  (id: GuideId) =>
  (text: SiteText, locale: SiteLocale): PageContent => {
    const guide = text.guides.items[id];
    const url = `${SITE_ORIGIN}${pagePath(locale, id)}`;
    const way = guide.steps.flatMap((step) => step.path ?? []);
    return {
      body: html`
        <article class="prose guide">
          <p class="crumb">
            <a href="${pagePath(locale, "guides")}">${text.guides.title}</a>
          </p>
          <h1>${guide.title}</h1>
          ${byline(text, locale, id)}
          <p class="lead">${guide.lead}</p>
          ${guide.hero ? figure(guide.hero, locale, true) : null}
          ${
            way.length > 0
              ? html`<div class="short-way">
                  <h2>${text.guides.shortWay}</h2>
                  ${clickPath(way, text.guides.path)}
                </div>`
              : null
          }
          <h2>${guide.stepsTitle}</h2>
          <ol class="steps">
            ${guide.steps.map(
              (step) =>
                html`<li>
                  <h3>${step.title}</h3>
                  <p>${step.text}</p>
                  ${step.path ? clickPath(step.path, text.guides.path) : null}
                  ${step.figure ? figure(step.figure, locale) : null}
                </li>`
            )}
          </ol>
          ${guide.sections.map((item) => section(item))}
          ${id === OPENS_THE_FILE ? null : next(text, locale)}
          ${authorBox(text)}
        </article>
      `,
      description: guide.description,
      structured: {
        "@context": "https://schema.org",
        "@graph": [
          articleData(id, locale, {
            description: guide.description,
            image: shotUrl(guide.hero?.shot ?? "import", locale),
            title: guide.title,
            url,
          }),
          { ...stepsData(guide), inLanguage: locale, url },
        ],
      },
      title: titled(guide.title),
    };
  };

/** One entry of the list of guides and comparisons. */
const entry = (
  locale: SiteLocale,
  page: ArticleId,
  title: string,
  lead: string
): Markup => html`
  <li>
    <h2><a href="${pagePath(locale, page)}">${title}</a></h2>
    <p>${lead}</p>
  </li>
`;

export const guidesPage = (
  text: SiteText,
  locale: SiteLocale
): PageContent => ({
  body: html`
    <article class="prose">
      <h1>${text.guides.title}</h1>
      <p class="lead">${text.guides.intro}</p>
      <ul class="guide-list">
        ${COMPARISON_IDS.map((id) => {
          const item = text.comparisons.items[id];
          return entry(locale, id, item.title, item.intro);
        })}
        ${GUIDE_IDS.map((id) => {
          const item = text.guides.items[id];
          return entry(locale, id, item.title, item.lead);
        })}
      </ul>
    </article>
  `,
  description: text.guides.description,
  title: titled(text.guides.title),
});

type CompareLabels = SiteText["comparisons"]["labels"];

const overviewRow = (program: ComparedProgram): Markup => html`
  <tr>
    <th scope="row">${program.name}</th>
    ${program.facts.map((fact) => html`<td>${fact}</td>`)}
  </tr>
`;

const programSection = (
  program: ComparedProgram,
  labels: CompareLabels
): Markup => html`
  <section class="program">
    <h2>${program.name}</h2>
    <p>${program.summary}</p>
    <dl class="facts">
      <dt>${labels.good}</dt>
      <dd>${program.good}</dd>
      <dt>${labels.limit}</dt>
      <dd>${program.limit}</dd>
      <dt>${labels.site}</dt>
      <dd>
        <a href="${program.url}" rel="noopener noreferrer"
          >${new URL(program.url).hostname}</a
        >
      </dd>
    </dl>
  </section>
`;

/** The programs as a list, as search engines read them. */
const listData = (
  comparison: Comparison,
  id: ComparisonId,
  url: string
): object => ({
  "@type": "ItemList",
  itemListElement: comparison.programs.map((program, index) => ({
    "@type": "ListItem",
    item: {
      "@type":
        id === "compareOnline" ? "WebApplication" : "SoftwareApplication",
      applicationCategory: "LifestyleApplication",
      description: program.summary,
      name: program.name,
      url: program.url,
    },
    position: index + 1,
  })),
  name: comparison.title,
  url,
});

/** A pointer to the other comparison, where the reader may be better off. */
const related = (
  comparison: Comparison,
  locale: SiteLocale,
  id: ComparisonId
): Markup => html`
  <p class="related">
    ${comparison.related.text}
    <a href="${pagePath(locale, OTHER_COMPARISON[id])}"
      >${comparison.related.link}</a
    >
  </p>
`;

export const comparisonPage =
  (id: ComparisonId) =>
  (text: SiteText, locale: SiteLocale): PageContent => {
    const comparison = text.comparisons.items[id];
    const { labels } = text.comparisons;
    const url = `${SITE_ORIGIN}${pagePath(locale, id)}`;
    const tableId = `${id}-overview`;
    return {
      body: html`
        <article class="prose compare">
          <p class="crumb">
            <a href="${pagePath(locale, "guides")}">${text.guides.title}</a>
          </p>
          <h1>${comparison.title}</h1>
          ${byline(text, locale, id)}
          <p class="lead">${comparison.intro}</p>
          ${related(comparison, locale, id)}
          <h2>${comparison.choose.title}</h2>
          <dl class="facts">
            ${comparison.choose.items.map(
              (item) =>
                html`<dt>${item.title}</dt>
                  <dd>${item.text}</dd>`
            )}
          </dl>
          <h2 id="${tableId}">${comparison.overview}</h2>
          <div
            class="table-scroll"
            role="region"
            aria-labelledby="${tableId}"
            tabindex="0"
          >
            <table>
              <thead>
                <tr>
                  <th scope="col">${labels.program}</th>
                  ${comparison.columns.map(
                    (column) => html`<th scope="col">${column}</th>`
                  )}
                </tr>
              </thead>
              <tbody>
                ${comparison.programs.map((program) => overviewRow(program))}
              </tbody>
            </table>
          </div>
          ${comparison.programs.map((program) =>
            programSection(program, labels)
          )}
          ${section(comparison.method)} ${authorBox(text)}
        </article>
      `,
      description: comparison.description,
      structured: {
        "@context": "https://schema.org",
        "@graph": [
          articleData(id, locale, {
            description: comparison.description,
            image: shotUrl("tree", locale),
            title: comparison.title,
            url,
          }),
          listData(comparison, id, url),
        ],
      },
      title: titled(comparison.title),
    };
  };
