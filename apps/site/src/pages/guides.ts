import { ARTICLE_DATES, AUTHOR } from "../articles";
import type { ArticleDates } from "../articles";
import { COMPARISON_IDS, EXPLAINER_IDS, GUIDE_IDS } from "../content/types";
import type {
  ArticleId,
  ComparedProgram,
  Comparison,
  ComparisonId,
  ExplainerId,
  ExplainerSection,
  Figure,
  Guide,
  GuideId,
  LegalSection,
  SiteLocale,
  SiteText,
  TextTable,
} from "../content/types";
import { html } from "../html";
import type { Markup } from "../html";
import { SITE_ORIGIN, WEB_APP_URL, hasVideo } from "../links";
import type { VideoId } from "../links";
import { OPERATOR } from "../operator";
import { pagePath } from "../routes";
import { glossaryLinks } from "./glossary-links";
import { titled } from "./layout";
import type { PageContent } from "./layout";
import { articleHero, figure, shot, shotUrl } from "./shot";
import { videoData, videoFigure } from "./video";

/**
 * Guides and comparisons answer questions that do not ask for Urahn. Each
 * text is written so that a sentence can be quoted on its own: the answer
 * first, then the steps, one fact per sentence. They are signed and dated,
 * because a reader and a search engine both want to know who says so and
 * since when.
 */

/** The guide that a guide ending with a file leads on to. */
const OPENS_THE_FILE: GuideId = "openGedcom";

/** Guides whose last step leaves a GEDCOM file in the reader's hands. */
const ENDS_WITH_FILE: ReadonlySet<GuideId> = new Set([
  "ancestry",
  "myHeritage",
]);

/** The tutorial an article shows, after its steps or its sections. */
const ARTICLE_VIDEOS: Readonly<Partial<Record<ArticleId, VideoId>>> = {
  ahnentafel: "views",
  kinshipTerms: "kinship",
  openGedcom: "openGedcom",
  startResearch: "addRelatives",
  viewGedcom: "views",
};

/** The tutorial of an article, if it has one in the page's language. */
const articleVideo = (
  id: ArticleId,
  locale: SiteLocale
): VideoId | undefined => {
  const tutorial = ARTICLE_VIDEOS[id];
  return tutorial && hasVideo(tutorial, locale) ? tutorial : undefined;
};

/** The tutorial of an article, shown after its steps or its sections. */
const articleVideoFigure = (
  id: ArticleId,
  text: SiteText,
  locale: SiteLocale
): Markup | null => {
  const tutorial = articleVideo(id, locale);
  return tutorial ? videoFigure(tutorial, text.videos, locale) : null;
};

/** The tutorial of an article, as search engines read it. */
const articleVideoData = (
  id: ArticleId,
  text: SiteText,
  locale: SiteLocale
): object[] => {
  const tutorial = articleVideo(id, locale);
  return tutorial
    ? [videoData(tutorial, text.videos.items[tutorial], locale)]
    : [];
};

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

export const longDate = (day: string, locale: SiteLocale): string =>
  new Intl.DateTimeFormat(DATE_LOCALES[locale], {
    dateStyle: "long",
    timeZone: "UTC",
  }).format(new Date(`${day}T00:00:00Z`));

const section = (item: LegalSection): Markup => html`
  <h2>${item.title}</h2>
  ${item.paragraphs.map((paragraph) => html`<p>${paragraph}</p>`)}
`;

/** When a page first appeared, as a `<time>` element. */
const publishedOn = ({ published }: ArticleDates, locale: SiteLocale): Markup =>
  html`<time datetime="${published}">${longDate(published, locale)}</time>`;

/** Who wrote the page and when it appeared, under the title. */
export const byline = (
  text: SiteText,
  locale: SiteLocale,
  dates: ArticleDates
): Markup => html`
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
        >${text.byline.published} ${publishedOn(dates, locale)}</span
      >
    </p>
  </div>
`;

/** The author at the end of the page, with a way to write. */
export const authorBox = (text: SiteText): Markup => html`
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
export const articleData = (
  dates: ArticleDates,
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
  dateModified: dates.modified,
  datePublished: dates.published,
  description: page.description,
  headline: page.title,
  image: `${SITE_ORIGIN}${page.image}`,
  inLanguage: locale,
  mainEntityOfPage: page.url,
  publisher: { "@type": "Organization", name: "Urahn", url: SITE_ORIGIN },
});

/** Where a page stands on the site, for search engines: one crumb per step. */
export const breadcrumbData = (
  crumbs: readonly { name: string; url: string }[]
): object => ({
  "@type": "BreadcrumbList",
  itemListElement: crumbs.map((crumb, index) => ({
    "@type": "ListItem",
    item: crumb.url,
    name: crumb.name,
    position: index + 1,
  })),
});

/** The crumbs of an article: the guides, then the article itself. */
export const articleCrumbs = (
  text: SiteText,
  locale: SiteLocale,
  title: string,
  url: string
): object =>
  breadcrumbData([
    {
      name: text.guides.title,
      url: `${SITE_ORIGIN}${pagePath(locale, "guides")}`,
    },
    { name: title, url },
  ]);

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
          ${byline(text, locale, ARTICLE_DATES[id])}
          <p class="lead">${guide.lead}</p>
          ${articleHero(guide.hero, locale)}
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
          ${articleVideoFigure(id, text, locale)}
          ${guide.sections.map((item) => section(item))}
          ${ENDS_WITH_FILE.has(id) ? next(text, locale) : null}
          ${glossaryLinks(id, text, locale)} ${authorBox(text)}
        </article>
      `,
      description: guide.description,
      structured: {
        "@context": "https://schema.org",
        "@graph": [
          articleData(ARTICLE_DATES[id], locale, {
            description: guide.description,
            image: shotUrl(guide.hero.shot, locale),
            title: guide.title,
            url,
          }),
          { ...stepsData(guide), inLanguage: locale, url },
          ...articleVideoData(id, text, locale),
          articleCrumbs(text, locale, guide.title, url),
        ],
      },
      title: titled(guide.title),
    };
  };

/** What the list of articles shows of one of them. */
interface Entry {
  hero: Figure;
  id: ArticleId;
  lead: string;
  title: string;
}

/** Every article, the newest first. */
const entries = (text: SiteText): Entry[] =>
  [
    ...COMPARISON_IDS.map((id) => {
      const item = text.comparisons.items[id];
      return { hero: item.hero, id, lead: item.intro, title: item.title };
    }),
    ...GUIDE_IDS.map((id) => ({ id, ...text.guides.items[id] })),
    ...EXPLAINER_IDS.map((id) => ({ id, ...text.explainers[id] })),
  ].toSorted((a, b) =>
    ARTICLE_DATES[b.id].published.localeCompare(ARTICLE_DATES[a.id].published)
  );

/** Cards in the first row load at once, the rest when they come near. */
const FIRST_ROW = 3;

/** One card of the list of articles; the title is the link. */
const card = (item: Entry, locale: SiteLocale, index: number): Markup => html`
  <li class="article-card">
    ${shot(item.hero.shot, locale, "", "card", index < FIRST_ROW)}
    <h2><a href="${pagePath(locale, item.id)}">${item.title}</a></h2>
    <p>${item.lead}</p>
    <p class="article-date">${publishedOn(ARTICLE_DATES[item.id], locale)}</p>
  </li>
`;

export const guidesPage = (
  text: SiteText,
  locale: SiteLocale
): PageContent => ({
  body: html`
    <article class="prose guides">
      <h1>${text.guides.title}</h1>
      <p class="lead">${text.guides.intro}</p>
      <ul class="article-cards">
        ${entries(text).map((item, index) => card(item, locale, index))}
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
          ${byline(text, locale, ARTICLE_DATES[id])}
          <p class="lead">${comparison.intro}</p>
          ${articleHero(comparison.hero, locale)}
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
          ${section(comparison.method)} ${glossaryLinks(id, text, locale)}
          ${authorBox(text)}
        </article>
      `,
      description: comparison.description,
      structured: {
        "@context": "https://schema.org",
        "@graph": [
          articleData(ARTICLE_DATES[id], locale, {
            description: comparison.description,
            image: shotUrl(comparison.hero.shot, locale),
            title: comparison.title,
            url,
          }),
          listData(comparison, id, url),
          articleCrumbs(text, locale, comparison.title, url),
        ],
      },
      title: titled(comparison.title),
    };
  };

/** A table within a text; it scrolls sideways on a narrow screen. */
const textTable = (table: TextTable, id: string): Markup => html`
  <div class="table-scroll" role="region" aria-labelledby="${id}" tabindex="0">
    <table>
      <caption id="${id}">
        ${table.caption}
      </caption>
      <thead>
        <tr>
          ${table.head.map((cell) => html`<th scope="col">${cell}</th>`)}
        </tr>
      </thead>
      <tbody>
        ${table.rows.map(
          ([first, ...rest]) =>
            html`<tr>
              <th scope="row">${first}</th>
              ${rest.map((cell) => html`<td>${cell}</td>`)}
            </tr>`
        )}
      </tbody>
    </table>
  </div>
`;

export const explainerSection = (
  item: ExplainerSection,
  locale: SiteLocale,
  id: string
): Markup => html`
  <h2>${item.title}</h2>
  ${item.paragraphs.map((paragraph) => html`<p>${paragraph}</p>`)}
  ${item.table ? textTable(item.table, id) : null}
  ${item.figure ? figure(item.figure, locale) : null}
`;

export const explainerPage =
  (id: ExplainerId) =>
  (text: SiteText, locale: SiteLocale): PageContent => {
    const explainer = text.explainers[id];
    const url = `${SITE_ORIGIN}${pagePath(locale, id)}`;
    return {
      body: html`
        <article class="prose guide">
          <p class="crumb">
            <a href="${pagePath(locale, "guides")}">${text.guides.title}</a>
          </p>
          <h1>${explainer.title}</h1>
          ${byline(text, locale, ARTICLE_DATES[id])}
          <p class="lead">${explainer.lead}</p>
          ${articleHero(explainer.hero, locale)}
          ${explainer.sections.map((item, index) =>
            explainerSection(item, locale, `${id}-table-${index + 1}`)
          )}
          ${articleVideoFigure(id, text, locale)}
          ${
            explainer.related
              ? html`<p class="related">
                  ${explainer.related.text}
                  <a href="${pagePath(locale, explainer.related.page)}"
                    >${explainer.related.link}</a
                  >
                </p>`
              : null
          }
          <p class="related">
            ${explainer.tryIt.text}
            <a href="${WEB_APP_URL}">${explainer.tryIt.link}</a>
          </p>
          ${glossaryLinks(id, text, locale)} ${authorBox(text)}
        </article>
      `,
      description: explainer.description,
      structured: {
        "@context": "https://schema.org",
        "@graph": [
          articleData(ARTICLE_DATES[id], locale, {
            description: explainer.description,
            image: shotUrl(explainer.hero.shot, locale),
            title: explainer.title,
            url,
          }),
          ...articleVideoData(id, text, locale),
          articleCrumbs(text, locale, explainer.title, url),
        ],
      },
      title: titled(explainer.title),
    };
  };
