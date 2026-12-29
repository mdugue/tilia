import { sentence } from "../changes";
import type { Change, News } from "../changes";
import { CHANGES_DE } from "../content/changes-de";
import type { SiteText } from "../content/types";
import { html } from "../html";
import type { Markup } from "../html";
import { SITE_ORIGIN } from "../links";
import { feedPath, hasPage, newsEntries, versionPath } from "../news";
import type { NewsEntry, VersionEntry } from "../news";
import { ANCHORS, pagePath, socialImagePath } from "../routes";
import type { SiteLocale } from "../site-locales";
import { AREA_NAMES, AREAS, groupHeading, storySections } from "../stories";
import type { Highlight, StoryGroup, StoryLine } from "../stories";
import { crumbs } from "./crumbs";
import { longDate } from "./guides";
import { titled } from "./layout";
import type { PageContent } from "./layout";
import {
  shot,
  shotUrl,
  versionHero,
  versionHeroUrl,
  versionShareUrl,
} from "./shot";

/** Fills `{name}` in a text of the page. */
const fill = (template: string, values: Record<string, string>): string =>
  template.replaceAll(
    /\{(?<name>[a-z]+)\}/gu,
    (whole, name: string) => values[name] ?? whole
  );

/** A change in the page's language: German has its own lines, the other languages read the English one. */
const changeItem = (change: Change, locale: SiteLocale): Markup => {
  const german =
    locale === "de" && change.pr !== undefined
      ? CHANGES_DE[change.pr]
      : undefined;
  if (german !== undefined) {
    return html`<li>${german}</li>`;
  }
  const lang = locale !== "en" && html` lang="en"`;
  return html`<li${lang}>${sentence(change.text)}</li>`;
};

/** The first highlight with a screenshot stands for its version. */
const leadShot = (highlights: readonly Highlight[]): Highlight | undefined =>
  highlights.find((highlight) => highlight.shot !== undefined);

const highlightShot = (
  highlight: Highlight,
  locale: SiteLocale,
  eager: boolean
): Markup | undefined =>
  highlight.shot === undefined
    ? undefined
    : shot(
        highlight.shot.name,
        locale,
        highlight.shot.alt[locale],
        "text",
        eager
      );

/** Version and day, or where the web app is ahead, above a version. */
const meta = (entry: NewsEntry, text: SiteText, locale: SiteLocale): Markup => {
  if (entry.date === undefined) {
    if (entry.version === undefined) {
      return html`<p class="news-meta">
        <span>${fill(text.news.since, { version: entry.since ?? "" })}</span>
      </p>`;
    }
    return html`<p class="news-meta">
      <span class="news-badge">${text.news.unreleased.title}</span>
      <span>${fill(text.news.upcoming, { version: entry.version })}</span>
    </p>`;
  }
  return html`<p class="news-meta">
    <span class="news-version"
      >${fill(text.news.version, { version: entry.version ?? "" })}</span
    >
    <time datetime="${entry.date}">${longDate(entry.date, locale)}</time>
  </p>`;
};

/** How many changes the page of a version lists, highlights included. */
const changeCount = (entry: NewsEntry): number => {
  const sections = storySections(entry.story, entry.changes);
  return (
    sections.highlights.length +
    sections.groups.reduce(
      (sum, group) => sum + group.lines.length + group.changes.length,
      0
    )
  );
};

const allLink = (
  entry: VersionEntry,
  text: SiteText,
  locale: SiteLocale
): Markup => {
  const count = changeCount(entry);
  const label = fill(count === 1 ? text.news.all.one : text.news.all.other, {
    count: String(count),
    version: entry.version,
  });
  return html`<p class="news-all">
    <a href="${versionPath(locale, entry.version)}">${label}</a>
  </p>`;
};

/** The lists of a version without a story: the changelog by kind. */
const changeLists = (
  groups: readonly StoryGroup[],
  text: SiteText,
  locale: SiteLocale
): Markup[] =>
  groups.map(
    (group) => html`
      <h3>${text.news.kinds[group.kind]}</h3>
      <ul>
        ${group.changes.map((change) => changeItem(change, locale))}
      </ul>
    `
  );

/**
 * A version on the page of all versions: its headline, its picture, its
 * highlights, and the way to every change. What the web app
 * has before a story is written is one list to open.
 */
const entryCard = (
  entry: NewsEntry,
  text: SiteText,
  locale: SiteLocale,
  first: boolean
): Markup => {
  const { story } = entry;
  const id = entry.date === undefined ? "web" : `v${entry.version}`;
  if (story === undefined || !hasPage(entry)) {
    const sections = storySections(undefined, entry.changes);
    const title =
      entry.version === undefined
        ? text.news.unreleased.title
        : fill(text.news.version, { version: entry.version });
    const summary = fill(text.news.showAll, {
      count: String(changeCount(entry)),
      version: entry.since ?? entry.version ?? "",
    });
    return html`
      <section class="news-entry" id="${id}">
        <div class="news-rail">${meta(entry, text, locale)}</div>
        <div class="news-body">
          <h2>${title}</h2>
          ${
            entry.since === undefined
              ? undefined
              : html`<p>
                  ${fill(text.news.unreleased.text, { version: entry.since })}
                </p>`
          }
          ${
            hasPage(entry)
              ? allLink(entry, text, locale)
              : html`<details class="news-details">
                  <summary>${summary}</summary>
                  <div>${changeLists(sections.groups, text, locale)}</div>
                </details>`
          }
        </div>
      </section>
    `;
  }
  // The hero stands for its version; without one, its first screenshot.
  const lead =
    story.hero === undefined ? leadShot(story.highlights) : undefined;
  return html`
    <section class="news-entry" id="${id}">
      <div class="news-rail">${meta(entry, text, locale)}</div>
      <div class="news-body">
        <h2 class="news-headline">
          <a href="${versionPath(locale, entry.version)}"
            >${story.headline[locale]}</a
          >
        </h2>
        ${
          entry.since === undefined
            ? undefined
            : html`<p class="news-note">
                ${fill(text.news.unreleased.text, { version: entry.since })}
              </p>`
        }
        ${
          story.hero === undefined
            ? undefined
            : versionHero(story.version, story.hero[locale], "text", first)
        }
        <div class="news-highlights">
          ${story.highlights.map(
            (highlight) => html`
              <section class="news-highlight">
                ${highlight === lead ? highlightShot(highlight, locale, first) : undefined}
                <h3>${highlight.title[locale]}</h3>
                <p>${highlight.text[locale]}</p>
              </section>
            `
          )}
        </div>
        ${allLink(entry, text, locale)}
      </div>
    </section>
  `;
};

/** The lines of a group under the part of Urahn they touch. */
const byArea = (lines: readonly StoryLine[], locale: SiteLocale): Markup[] =>
  AREAS.flatMap((area) => {
    const inArea = lines.filter((line) => line.area === area);
    if (inArea.length === 0) {
      return [];
    }
    return [
      html`<h3>${AREA_NAMES[area][locale]}</h3>
        <ul>
          ${inArea.map((line) => html`<li>${line.text[locale]}</li>`)}
        </ul>`,
    ];
  });

/** The links to the next newer and older version. */
const neighbours = (
  entries: readonly VersionEntry[],
  index: number,
  text: SiteText,
  locale: SiteLocale
): Markup => {
  const link = (entry: VersionEntry | undefined, label: string, rel: string) =>
    entry === undefined
      ? undefined
      : html`<a
          class="news-neighbour"
          rel="${rel}"
          href="${versionPath(locale, entry.version)}"
        >
          <span>${label}</span>
          <strong
            >${fill(text.news.version, { version: entry.version })}</strong
          >
          ${entry.story === undefined ? undefined : html`<em>${entry.story.headline[locale]}</em>`}
        </a>`;
  return html`<nav
    class="news-neighbours"
    aria-label="${text.news.neighbours.label}"
  >
    ${link(entries[index - 1], text.news.neighbours.newer, "next")}
    ${link(entries[index + 1], text.news.neighbours.older, "prev")}
  </nav>`;
};

const download = (text: SiteText, locale: SiteLocale): Markup => html`
  <p class="news-download">
    ${text.news.download.text}
    <a href="${pagePath(locale, "home")}#${ANCHORS.download}"
      >${text.news.download.link}</a
    >
  </p>
`;

export const headlineOf = (
  entry: VersionEntry,
  text: SiteText,
  locale: SiteLocale
) =>
  entry.story?.headline[locale] ??
  fill(text.news.version, { version: entry.version });

/** The title of the page of a version, as tabs and search results show it. */
export const versionTitle = (
  entry: VersionEntry,
  text: SiteText,
  locale: SiteLocale
): string =>
  fill(text.news.detailTitle, {
    headline: headlineOf(entry, text, locale),
    version: entry.version,
  });

export const versionDescription = (
  entry: VersionEntry,
  text: SiteText,
  locale: SiteLocale
): string =>
  fill(
    entry.date === undefined
      ? text.news.detailUpcomingDescription
      : text.news.detailDescription,
    {
      date: entry.date === undefined ? "" : longDate(entry.date, locale),
      headline: headlineOf(entry, text, locale),
      version: entry.version,
    }
  );

/** The picture that stands for a version: its hero, a screenshot, or that of the site. */
const versionImage = (entry: VersionEntry, locale: SiteLocale): string => {
  const { story } = entry;
  if (story?.hero !== undefined) {
    return versionHeroUrl(story.version);
  }
  const lead = leadShot(story?.highlights ?? []);
  return lead?.shot === undefined
    ? socialImagePath(locale)
    : shotUrl(lead.shot.name, locale);
};

/** The data of a version for search engines: a post about a version of the app. */
const versionData = (
  entry: VersionEntry,
  text: SiteText,
  locale: SiteLocale
): object => {
  const url = `${SITE_ORIGIN}${versionPath(locale, entry.version)}`;
  const title = versionTitle(entry, text, locale);
  return {
    "@context": "https://schema.org",
    "@graph": [
      {
        "@type": "BlogPosting",
        about: {
          "@type": "SoftwareApplication",
          applicationCategory: "LifestyleApplication",
          name: "Urahn",
          operatingSystem: "macOS, Windows, Web",
          softwareVersion: entry.version,
          url: SITE_ORIGIN,
        },
        ...(entry.date === undefined ? {} : { datePublished: entry.date }),
        description: versionDescription(entry, text, locale),
        headline: title,
        image: `${SITE_ORIGIN}${versionImage(entry, locale)}`,
        inLanguage: locale,
        mainEntityOfPage: url,
        publisher: { "@type": "Organization", name: "Urahn", url: SITE_ORIGIN },
      },
    ],
  };
};

/**
 * The page of a version: its story with every picture, then every other
 * change, the new ones and the fixes by the part of Urahn they touch.
 */
export const versionPage =
  (news: News, version: string) =>
  (text: SiteText, locale: SiteLocale): PageContent => {
    const entries = newsEntries(news).filter(hasPage);
    const index = entries.findIndex((entry) => entry.version === version);
    const entry = entries[index];
    if (entry === undefined) {
      throw new Error(`Version ${version} is not on the page "Neu in Urahn".`);
    }
    const sections = storySections(entry.story, entry.changes);
    return {
      body: html`
        <article class="prose news news-release-page">
          ${crumbs(text, locale, "news")} ${meta(entry, text, locale)}
          <h1>${headlineOf(entry, text, locale)}</h1>
          ${
            entry.since === undefined
              ? undefined
              : html`<p class="lead">
                  ${fill(text.news.unreleased.text, { version: entry.since })}
                </p>`
          }
          ${
            entry.story?.hero === undefined
              ? undefined
              : versionHero(
                  entry.version,
                  entry.story.hero[locale],
                  "text",
                  true
                )
          }
          ${sections.highlights.map(
            (highlight, at) => html`
              <section class="news-highlight news-highlight-large">
                <h2>${highlight.title[locale]}</h2>
                <p>${highlight.text[locale]}</p>
                ${highlightShot(highlight, locale, at === 0 && entry.story?.hero === undefined)}
              </section>
            `
          )}
          ${sections.groups.map(
            (group) => html`
              <section class="news-group">
                <h2>${groupHeading(group, sections, text.news)}</h2>
                ${byArea(group.lines, locale)}
                ${
                  group.changes.length === 0
                    ? undefined
                    : html`${group.lines.length > 0 ? html`<h3>${text.news.others}</h3>` : undefined}
                        <ul>
                          ${group.changes.map((change) => changeItem(change, locale))}
                        </ul>`
                }
              </section>
            `
          )}
          ${neighbours(entries, index, text, locale)} ${download(text, locale)}
        </article>
      `,
      description: versionDescription(entry, text, locale),
      parent: "news",
      shareImage:
        entry.story?.hero === undefined
          ? undefined
          : {
              alt: entry.story.hero[locale],
              path: versionShareUrl(entry.version),
            },
      structured: versionData(entry, text, locale),
      title: versionTitle(entry, text, locale),
    };
  };

/** The page of all versions as a list for search engines. */
const listData = (
  entries: readonly NewsEntry[],
  text: SiteText,
  locale: SiteLocale
): object => ({
  "@context": "https://schema.org",
  "@type": "CollectionPage",
  description: text.news.description,
  inLanguage: locale,
  mainEntity: {
    "@type": "ItemList",
    itemListElement: entries.filter(hasPage).map((entry, index) => ({
      "@type": "ListItem",
      name: versionTitle(entry, text, locale),
      position: index + 1,
      url: `${SITE_ORIGIN}${versionPath(locale, entry.version)}`,
    })),
  },
  name: text.news.title,
  url: `${SITE_ORIGIN}${pagePath(locale, "news")}`,
});

/** "Neu in Urahn": what the web app already has, then every version. */
export const newsPage =
  (news: News) =>
  (text: SiteText, locale: SiteLocale): PageContent => {
    const entries = newsEntries(news);
    return {
      body: html`
        <article class="prose news">
          <h1>${text.news.title}</h1>
          <p class="lead">${text.news.lead}</p>
          <p>${text.news.intro}</p>
          <p class="news-feed">
            <a href="${feedPath(locale)}" type="application/atom+xml"
              >${text.news.feed.link}</a
            >
          </p>
          <div class="news-list">
            ${entries.map((entry, index) =>
              entryCard(entry, text, locale, index === 0)
            )}
          </div>
          ${download(text, locale)}
        </article>
      `,
      description: text.news.description,
      feed: feedPath(locale),
      structured: listData(entries, text, locale),
      title: titled(text.news.title),
    };
  };
