import { byKind } from "../changes";
import type { Change, News, Release } from "../changes";
import { CHANGES_DE } from "../content/changes-de";
import { STORIES } from "../content/stories";
import type { SiteLocale, SiteText } from "../content/types";
import { html } from "../html";
import type { Markup } from "../html";
import { ANCHORS, pagePath } from "../routes";
import { AREA_NAMES, byArea, storyOf, untold } from "../stories";
import type { Highlight, Story, StoryLine } from "../stories";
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

const group = (heading: string, items: readonly Markup[]): Markup | undefined =>
  items.length === 0
    ? undefined
    : html`
        <h3>${heading}</h3>
        <ul>
          ${items}
        </ul>
      `;

/**
 * A version as its story tells it: the highlights, then the other new
 * things and the fixes by the part of Urahn they touch. A change the story
 * does not speak of still follows in its changelog words.
 */
const storyBody = (
  story: Story,
  changes: readonly Change[],
  text: SiteText,
  locale: SiteLocale
): Markup => {
  const rest = untold(changes, story);
  const restOf = (kind: Change["kind"]): Markup[] =>
    rest
      .filter((change) => change.kind === kind)
      .map((change) => changeItem(change, locale));
  const moreHeading =
    story.highlights.length > 0 ? text.news.more : text.news.kinds.feat;
  return html`
    ${story.highlights.map((highlight) => highlightBlock(highlight, locale))}
    ${group(moreHeading, [
      ...byArea(story.more).map((line) => storyItem(line, locale)),
      ...restOf("feat"),
    ])}
    ${group(text.news.kinds.fix, [
      ...byArea(story.fixed).map((line) => storyItem(line, locale)),
      ...restOf("fix"),
    ])}
    ${group(text.news.kinds.perf, restOf("perf"))}
    ${group(text.news.kinds.revert, restOf("revert"))}
  `;
};

const releaseSection = (
  release: Release,
  text: SiteText,
  locale: SiteLocale
): Markup => {
  const story = storyOf(STORIES, release.version);
  return html`
    <section class="news-release" id="v${release.version}">
      <h2>${withVersion(text.news.version, release.version)}</h2>
      <p class="news-date">
        <time datetime="${release.date}"
          >${longDate(release.date, locale)}</time
        >
      </p>
      ${
        story === undefined
          ? changeList(release.changes, text, locale)
          : html`
              <p class="news-headline">${story.headline[locale]}</p>
              ${storyBody(story, release.changes, text, locale)}
            `
      }
    </section>
  `;
};

/**
 * The story written for the version that is still to come: one whose
 * version is not among the released ones.
 */
const nextStory = (news: News): Story | undefined => {
  const released = new Set(news.releases.map((release) => release.version));
  return STORIES.find((story) => !released.has(story.version));
};

const unreleasedSection = (
  news: News,
  text: SiteText,
  locale: SiteLocale
): Markup | undefined => {
  const { unreleased } = news;
  if (unreleased === undefined || unreleased.changes.length === 0) {
    return undefined;
  }
  const story = nextStory(news);
  return html`
    <section class="news-release" id="web">
      <h2>${text.news.unreleased.title}</h2>
      <p>${withVersion(text.news.unreleased.text, unreleased.since)}</p>
      ${
        story === undefined
          ? changeList(unreleased.changes, text, locale)
          : storyBody(story, unreleased.changes, text, locale)
      }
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
