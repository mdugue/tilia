/**
 * The versions the page "Neu in Urahn" shows, each with its story where one
 * was written: what the web app already has, then every release, newest
 * first. A version gets a page of its own with every change; the page of
 * all versions tells each by its headline and highlights and leads there.
 */
import type { Change, News } from "./changes";
import { STORIES } from "./content/stories";
import type { SiteLocale } from "./content/types";
import type { Address } from "./routes";
import { ADDRESSES } from "./routes";
import { isNewerVersion, storyOf } from "./stories";
import type { Story } from "./stories";

export interface NewsEntry {
  changes: readonly Change[];
  /** The day of the release, as `YYYY-MM-DD`; none for what is only in the web app. */
  date?: string;
  /**
   * For what is only in the web app: the last version, which it follows.
   * `undefined` for a release.
   */
  since?: string;
  story?: Story;
  /**
   * The version. What is only in the web app has one once the story of the
   * next version is written; until then it has no page of its own.
   */
  version?: string;
}

/** The story of the next version: the oldest one after the last release. */
const nextStory = (
  stories: readonly Story[],
  since: string
): Story | undefined =>
  stories.findLast((story) => isNewerVersion(story.version, since));

/** What the web app already has, if anything, then every release. */
export const newsEntries = (
  news: News,
  stories: readonly Story[] = STORIES
): NewsEntry[] => {
  const { unreleased } = news;
  const ahead: NewsEntry[] = [];
  if (unreleased !== undefined && unreleased.changes.length > 0) {
    const story = nextStory(stories, unreleased.since);
    ahead.push({
      changes: unreleased.changes,
      since: unreleased.since,
      ...(story === undefined ? {} : { story, version: story.version }),
    });
  }
  return [
    ...ahead,
    ...news.releases.map((release): NewsEntry => {
      const story = storyOf(stories, release.version);
      return {
        changes: release.changes,
        date: release.date,
        ...(story === undefined ? {} : { story }),
        version: release.version,
      };
    }),
  ];
};

/** An entry that has a page of its own. */
export type VersionEntry = NewsEntry & { version: string };

export const hasPage = (entry: NewsEntry): entry is VersionEntry =>
  entry.version !== undefined;

/** Where the page of a version lives: below the page of all versions. */
export const versionAddress = (version: string): Address => ({
  de: `${ADDRESSES.news.de}${version}/`,
  en: `${ADDRESSES.news.en}${version}/`,
  es: `${ADDRESSES.news.es}${version}/`,
  fr: `${ADDRESSES.news.fr}${version}/`,
  pt: `${ADDRESSES.news.pt}${version}/`,
});

export const versionPath = (locale: SiteLocale, version: string): string =>
  versionAddress(version)[locale];

/** Where the feed of the versions lives, one per language. */
export const feedPath = (locale: SiteLocale): string =>
  `${ADDRESSES.news[locale]}feed.xml`;
