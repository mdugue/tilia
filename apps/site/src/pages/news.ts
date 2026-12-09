import { sentence } from "../changes";
import type { Change, News, Release } from "../changes";
import { CHANGES_DE } from "../content/changes-de";
import { STORIES } from "../content/stories";
import type { SiteLocale, SiteText } from "../content/types";
import { html } from "../html";
import type { Markup } from "../html";
import { ANCHORS, pagePath } from "../routes";
import {
  AREA_NAMES,
  groupHeading,
  isNewerVersion,
  storyOf,
  storySections,
} from "../stories";
import type { Highlight, Story, StoryLine } from "../stories";
import { longDate } from "./guides";
import { titled } from "./layout";
import type { PageContent } from "./layout";

const VERSION = "{version}";

const withVersion = (text: string, version: string): string =>
  text.replace(VERSION, version);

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

const highlightBlock = (
  highlight: Highlight,
  locale: SiteLocale
): Markup => html`
  <section class="news-highlight">
    <h3>${highlight.title[locale]}</h3>
    <p>${highlight.text[locale]}</p>
  </section>
`;

const storyItem = (line: StoryLine, locale: SiteLocale): Markup =>
  html`<li>
    <strong>${AREA_NAMES[line.area][locale]}:</strong> ${line.text[locale]}
  </li>`;

/**
 * A version as its story tells it, or as the changelog lists it where no
 * story was written (`storySections`).
 */
const versionBody = (
  story: Story | undefined,
  changes: readonly Change[],
  text: SiteText,
  locale: SiteLocale
): Markup => {
  const sections = storySections(story, changes);
  return html`
    ${
      story === undefined
        ? undefined
        : html`<p class="news-headline">${story.headline[locale]}</p>`
    }
    ${sections.highlights.map((highlight) => highlightBlock(highlight, locale))}
    ${sections.groups.map(
      (group) => html`
        <h3>${groupHeading(group, sections, text.news)}</h3>
        <ul>
          ${group.lines.map((line) => storyItem(line, locale))}
          ${group.changes.map((change) => changeItem(change, locale))}
        </ul>
      `
    )}
  `;
};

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
    ${versionBody(storyOf(STORIES, release.version), release.changes, text, locale)}
  </section>
`;

/**
 * The story written for the version that is still to come: one whose
 * version is not among the released ones.
 */
/** The story of the next version: the oldest one after the last release. */
const nextStory = (since: string): Story | undefined =>
  STORIES.findLast((story) => isNewerVersion(story.version, since));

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
      ${versionBody(nextStory(unreleased.since), unreleased.changes, text, locale)}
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
