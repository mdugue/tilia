import { GUIDE_IDS } from "../content/types";
import type {
  ComparedProgram,
  Guide,
  GuideId,
  LegalSection,
  SiteLocale,
  SiteText,
} from "../content/types";
import { html } from "../html";
import type { Markup } from "../html";
import { SITE_ORIGIN } from "../links";
import { pagePath } from "../routes";
import { titled } from "./layout";
import type { PageContent } from "./layout";

/**
 * Guides and the comparison answer questions that do not ask for Urahn.
 * Each text is written so that a sentence can be quoted on its own: the
 * answer first, then the steps, one fact per sentence.
 */

/** The guide that a guide ending with a file leads on to. */
const OPENS_THE_FILE: GuideId = "openGedcom";

const section = (item: LegalSection): Markup => html`
  <h2>${item.title}</h2>
  ${item.paragraphs.map((paragraph) => html`<p>${paragraph}</p>`)}
`;

/** The steps of a guide, as search engines read them. */
const guideData = (guide: Guide, locale: SiteLocale, url: string): object => ({
  "@context": "https://schema.org",
  "@type": "HowTo",
  description: guide.lead,
  inLanguage: locale,
  name: guide.title,
  step: guide.steps.map((step, index) => ({
    "@type": "HowToStep",
    name: step.title,
    position: index + 1,
    text: step.text,
  })),
  url,
});

/** What follows a guide that ends with a file in hand. */
const next = (text: SiteText, locale: SiteLocale): Markup => html`
  <h2>${text.guides.next.title}</h2>
  <p>${text.guides.next.text}</p>
  <p>
    <a href="${pagePath(locale, OPENS_THE_FILE)}">${text.guides.next.link}</a>
  </p>
`;

export const guidePage =
  (id: GuideId) =>
  (text: SiteText, locale: SiteLocale): PageContent => {
    const guide = text.guides.items[id];
    return {
      body: html`
        <article class="prose guide">
          <p class="crumb">
            <a href="${pagePath(locale, "guides")}">${text.guides.all}</a>
          </p>
          <h1>${guide.title}</h1>
          <p class="lead">${guide.lead}</p>
          <h2>${guide.stepsTitle}</h2>
          <ol class="steps">
            ${guide.steps.map(
              (step) =>
                html`<li>
                  <h3>${step.title}</h3>
                  <p>${step.text}</p>
                </li>`
            )}
          </ol>
          ${guide.sections.map((item) => section(item))}
          ${id === OPENS_THE_FILE ? null : next(text, locale)}
        </article>
      `,
      description: guide.description,
      structured: guideData(
        guide,
        locale,
        `${SITE_ORIGIN}${pagePath(locale, id)}`
      ),
      title: titled(guide.title),
    };
  };

export const guidesPage = (
  text: SiteText,
  locale: SiteLocale
): PageContent => ({
  body: html`
    <article class="prose">
      <h1>${text.guides.title}</h1>
      <p class="lead">${text.guides.intro}</p>
      <ul class="guide-list">
        ${GUIDE_IDS.map(
          (id) =>
            html`<li>
              <h2>
                <a href="${pagePath(locale, id)}"
                  >${text.guides.items[id].title}</a
                >
              </h2>
              <p>${text.guides.items[id].lead}</p>
            </li>`
        )}
        <li>
          <h2>
            <a href="${pagePath(locale, "compare")}">${text.compare.title}</a>
          </h2>
          <p>${text.compare.intro}</p>
        </li>
      </ul>
    </article>
  `,
  description: text.guides.description,
  title: titled(text.guides.title),
});

type CompareLabels = SiteText["compare"]["labels"];

const overviewRow = (program: ComparedProgram): Markup => html`
  <tr>
    <th scope="row">${program.name}</th>
    <td>${program.systems}</td>
    <td>${program.price}</td>
    <td>${program.data}</td>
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
const compareData = (
  { compare }: SiteText,
  locale: SiteLocale,
  url: string
): object => ({
  "@context": "https://schema.org",
  "@type": "ItemList",
  description: compare.intro,
  inLanguage: locale,
  itemListElement: compare.programs.map((program, index) => ({
    "@type": "ListItem",
    item: {
      "@type": "SoftwareApplication",
      applicationCategory: "LifestyleApplication",
      description: program.summary,
      name: program.name,
      operatingSystem: program.systems,
      url: program.url,
    },
    position: index + 1,
  })),
  name: compare.title,
  url,
});

export const comparePage = (
  text: SiteText,
  locale: SiteLocale
): PageContent => {
  const { compare } = text;
  return {
    body: html`
      <article class="prose compare">
        <h1>${compare.title}</h1>
        <p class="lead">${compare.intro}</p>
        <p class="muted">${compare.updated}</p>
        <h2>${compare.choose.title}</h2>
        <dl class="facts">
          ${compare.choose.items.map(
            (item) =>
              html`<dt>${item.title}</dt>
                <dd>${item.text}</dd>`
          )}
        </dl>
        <h2 id="ueberblick">${compare.overview}</h2>
        <div
          class="table-scroll"
          role="region"
          aria-labelledby="ueberblick"
          tabindex="0"
        >
          <table>
            <thead>
              <tr>
                <th scope="col">${compare.labels.program}</th>
                <th scope="col">${compare.labels.systems}</th>
                <th scope="col">${compare.labels.price}</th>
                <th scope="col">${compare.labels.data}</th>
              </tr>
            </thead>
            <tbody>
              ${compare.programs.map((program) => overviewRow(program))}
            </tbody>
          </table>
        </div>
        ${compare.programs.map((program) =>
          programSection(program, compare.labels)
        )}
        ${section(compare.method)}
      </article>
    `,
    description: compare.description,
    structured: compareData(
      text,
      locale,
      `${SITE_ORIGIN}${pagePath(locale, "compare")}`
    ),
    title: titled(compare.title),
  };
};
