import { byKind } from "../changes";
import type { Change, News, Release } from "../changes";
import { CHANGES_DE } from "../content/changes-de";
import type { SiteLocale, SiteText } from "../content/types";
import { html } from "../html";
import type { Markup } from "../html";
import { ANCHORS, pagePath } from "../routes";
import { longDate } from "./guides";
import { titled } from "./layout";
import type { PageContent } from "./layout";

const VERSION = "{version}";

const withVersion = (text: string, version: string): string =>
  text.replace(VERSION, version);

/** The changelog writes a change as a title would continue: lower case. */
const sentence = (text: string): string =>
  text.charAt(0).toUpperCase() + text.slice(1);

/** A change in the page's language; in English where no German line exists yet. */
const changeItem = (change: Change, locale: SiteLocale): Markup => {
  const german =
    locale === "de" && change.pr !== undefined
      ? CHANGES_DE[change.pr]
      : undefined;
  if (german !== undefined) {
    return html`<li>${german}</li>`;
  }
  const lang = locale === "de" && html` lang="en"`;
  return html`<li${lang}>${sentence(change.text)}</li>`;
};

const changeList = (
  changes: readonly Change[],
  text: SiteText,
  locale: SiteLocale
): Markup =>
  html`${byKind(changes).map(
    (group) => html`
      <h3>${text.news.kinds[group.kind]}</h3>
      <ul>
        ${group.changes.map((change) => changeItem(change, locale))}
      </ul>
    `
  )}`;

const releaseSection = (
  release: Release,
  text: SiteText,
  locale: SiteLocale
): Markup => html`
  <section class="news-release" id="v${release.version}">
    <h2>${withVersion(text.news.version, release.version)}</h2>
    <p class="news-date">
      <time datetime="${release.date}">${longDate(release.date, locale)}</time>
    </p>
    ${changeList(release.changes, text, locale)}
  </section>
`;

const unreleasedSection = (
  news: News,
  text: SiteText,
  locale: SiteLocale
): Markup | undefined => {
  const { unreleased } = news;
  if (unreleased === undefined || unreleased.changes.length === 0) {
    return undefined;
  }
  return html`
    <section class="news-release" id="web">
      <h2>${text.news.unreleased.title}</h2>
      <p>${withVersion(text.news.unreleased.text, unreleased.since)}</p>
      ${changeList(unreleased.changes, text, locale)}
    </section>
  `;
};

/** "Neu in Urahn": what the web app already has, then every version. */
export const newsPage =
  (news: News) =>
  (text: SiteText, locale: SiteLocale): PageContent => ({
    body: html`
      <article class="prose news">
        <h1>${text.news.title}</h1>
        <p class="lead">${text.news.lead}</p>
        <p>${text.news.intro}</p>
        ${unreleasedSection(news, text, locale)}
        ${news.releases.map((release) => releaseSection(release, text, locale))}
        <p class="news-download">
          ${text.news.download.text}
          <a href="${pagePath(locale, "home")}#${ANCHORS.download}"
            >${text.news.download.link}</a
          >
        </p>
      </article>
    `,
    description: text.news.description,
    title: titled(text.news.title),
  });
