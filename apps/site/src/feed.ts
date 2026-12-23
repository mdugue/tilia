/**
 * The versions as an Atom feed, one per language, so that a feed reader
 * learns of a new version without a visit. One entry per released version,
 * with its headline and highlights; the page of the version has the rest.
 */
import type { News } from "./changes";
import type { SiteText } from "./content/types";
import { escapeHtml, html } from "./html";
import { SITE_ORIGIN } from "./links";
import { feedPath, hasPage, newsEntries, versionPath } from "./news";
import type { VersionEntry } from "./news";
import { versionDescription, versionTitle } from "./pages/news";
import { pagePath } from "./routes";
import type { SiteLocale } from "./site-locales";

const NOON = "T12:00:00Z";

/** What an entry holds: the highlights, or the changelog's words without a story. */
const content = (entry: VersionEntry, locale: SiteLocale): string => {
  if (entry.story === undefined) {
    return html`<ul>
      ${entry.changes.map((change) => html`<li>${change.text}</li>`)}
    </ul>`.markup;
  }
  return html`${entry.story.highlights.map(
    (highlight) =>
      html`<h2>${highlight.title[locale]}</h2>
        <p>${highlight.text[locale]}</p>`
  )}`.markup;
};

const entryXml = (
  entry: VersionEntry & { date: string },
  text: SiteText,
  locale: SiteLocale
): string => {
  const url = `${SITE_ORIGIN}${versionPath(locale, entry.version)}`;
  return [
    "<entry>",
    `<title>${escapeHtml(versionTitle(entry, text, locale))}</title>`,
    `<link rel="alternate" type="text/html" href="${url}"/>`,
    `<id>${url}</id>`,
    `<published>${entry.date}${NOON}</published>`,
    `<updated>${entry.date}${NOON}</updated>`,
    `<summary>${escapeHtml(versionDescription(entry, text, locale))}</summary>`,
    `<content type="html">${escapeHtml(content(entry, locale))}</content>`,
    "</entry>",
  ].join("");
};

/** The feed of one language, newest version first. */
export const newsFeed = (
  news: News,
  text: SiteText,
  locale: SiteLocale
): string => {
  const released = newsEntries(news).filter(
    (entry): entry is VersionEntry & { date: string } =>
      hasPage(entry) && entry.date !== undefined
  );
  const updated = released[0]?.date ?? "2026-12-01";
  const page = `${SITE_ORIGIN}${pagePath(locale, "news")}`;
  return `<?xml version="1.0" encoding="utf-8"?>\n${[
    `<feed xmlns="http://www.w3.org/2005/Atom" xml:lang="${locale}">`,
    `<title>${escapeHtml(text.news.feed.title)}</title>`,
    `<subtitle>${escapeHtml(text.news.lead)}</subtitle>`,
    `<link rel="alternate" type="text/html" href="${page}"/>`,
    `<link rel="self" type="application/atom+xml" href="${SITE_ORIGIN}${feedPath(locale)}"/>`,
    `<id>${page}</id>`,
    `<updated>${updated}${NOON}</updated>`,
    "<author><name>Urahn</name></author>",
    `<icon>${SITE_ORIGIN}/favicon.svg</icon>`,
    ...released.map((entry) => entryXml(entry, text, locale)),
    "</feed>",
  ].join("\n")}\n`;
};
