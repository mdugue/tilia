import type { News } from "../changes";
import { GLOSSARY_IDS } from "../content/types";
import type {
  Feature,
  InstallGuide,
  Showcase,
  SiteText,
} from "../content/types";
import { headline } from "../headline";
import { html } from "../html";
import type { Markup } from "../html";
import {
  APP_LOCALES,
  CHANNEL_IDS,
  CHANNELS,
  DOWNLOADS,
  DOWNLOAD_SYSTEMS,
  RELEASES_URL,
  SITE_ORIGIN,
  STORE_LINKS,
  SYSTEM_NAMES,
  videosIn,
  WEB_APP_URL,
} from "../links";
import type { DownloadSystem } from "../links";
import { hasPage, newsEntries, versionPath } from "../news";
import { ANCHORS, pagePath, socialImagePath } from "../routes";
import type { PageId } from "../routes";
import { SITE_LOCALES } from "../site-locales";
import type { SiteLocale } from "../site-locales";
import { articleEntries } from "./guides";
import { titled } from "./layout";
import type { PageContent } from "./layout";
import { headlineOf } from "./news";
import { imageSet, shot, shotUrl } from "./shot";
import { poster, videoData } from "./video";

const downloadButton = (system: DownloadSystem, guide: InstallGuide): Markup =>
  html`<a
    class="button button-primary"
    data-system="${system}"
    href="${STORE_LINKS[system] ?? DOWNLOADS[system]}"
    >${guide.button}</a
  >`;

/** The installer file, for a system whose button leads to a store. */
const installerLink = (system: DownloadSystem, guide: InstallGuide): Markup =>
  STORE_LINKS[system] && guide.installer
    ? html`<a class="download-installer" href="${DOWNLOADS[system]}"
        >${guide.installer}</a
      >`
    : html``;

/** The rings are square; the smaller copy is for phones and 1x screens. */
const RINGS_WIDTH = 1800;
const RINGS_SMALL = 900;
/** Follows the width of `.hero-rings img` in the stylesheet. */
const RINGS_SIZES =
  "(min-width: 81.25rem) 97.5rem, (min-width: 40rem) 120vw, 48rem";

const ringsSet = (scheme: "dark" | "light"): string =>
  imageSet(`/paper/rings-${scheme}`, RINGS_SMALL, RINGS_WIDTH);

/**
 * The mark's growth rings as circles of paper laid on each other, behind the
 * headline and the screenshot. Decoration only, so it has no words.
 */
const rings = (): Markup => html`
  <picture class="hero-rings">
    <source
      srcset="${ringsSet("dark")}"
      sizes="${RINGS_SIZES}"
      media="(prefers-color-scheme: dark)"
      type="image/webp"
    />
    <img
      src="/paper/rings-light.webp"
      srcset="${ringsSet("light")}"
      sizes="${RINGS_SIZES}"
      width="${RINGS_WIDTH}"
      height="${RINGS_WIDTH}"
      alt=""
      decoding="async"
    />
  </picture>
`;

const hero = (text: SiteText, locale: SiteLocale): Markup => html`
  <section class="hero">
    ${rings()}
    <h1>${headline(text.hero.title)}</h1>
    <p class="lead">${text.hero.lead}</p>
    <div class="hero-actions">
      ${DOWNLOAD_SYSTEMS.map((system) =>
        downloadButton(system, text.download.guides[system])
      )}
    </div>
    <p class="hero-note">
      ${text.hero.note}
      <a href="${WEB_APP_URL}">${text.hero.browser}</a>
    </p>
    ${shot("tree", locale, text.hero.shotAlt, "hero")}
  </section>
`;

const showcase = (item: Showcase, locale: SiteLocale): Markup => html`
  <article class="showcase">
    <div class="showcase-text">
      <h2>${item.title}</h2>
      <p>${item.text}</p>
    </div>
    ${shot(item.shot, locale, item.alt, "showcase")}
  </article>
`;

/** The tutorials: the first one large, the others in two columns under it. */
const videos = (
  text: SiteText["videos"],
  locale: SiteLocale
): Markup | null => {
  const [first, ...others] = videosIn(locale);
  if (first === undefined) {
    return null;
  }
  return html`
    <section class="section">
      <h2>${text.title}</h2>
      <p class="lead">${text.lead}</p>
      ${poster(first, text.items[first], text.play, "hero", locale)}
      <h3 class="videos-title">${text.more}</h3>
      <ul class="videos">
        ${others.map(
          (id) =>
            html`<li>
              ${poster(id, text.items[id], text.play, "video", locale)}
              <h4>${text.items[id].title}</h4>
              <p class="muted">${text.items[id].caption}</p>
            </li>`
        )}
      </ul>
      <p class="muted video-note">${text.note}</p>
    </section>
  `;
};

const card = (item: Feature): Markup => html`
  <li class="card">
    <h3>${item.title}</h3>
    <p>${item.text}</p>
  </li>
`;

const guide = (system: DownloadSystem, item: InstallGuide): Markup => html`
  <article class="download-card" data-system="${system}">
    <h3>${SYSTEM_NAMES[system]}</h3>
    <p class="muted">${item.requirement}</p>
    ${downloadButton(system, item)} ${installerLink(system, item)}
    <details>
      <summary>${item.stepsTitle}</summary>
      <div>
        <ol>
          ${item.steps.map((step) => html`<li>${step}</li>`)}
        </ol>
      </div>
    </details>
  </article>
`;

/** How many links each card of "Zum Weiterlesen" shows. */
const MORE_LINKS = 3;
/** Pages of the lexicon the home page names: what people look up most. */
const MORE_TERMS = ["kurrent", "kirchenbuch", "toterPunkt"] as const;

interface MoreLink {
  href: string;
  label: string;
  /** A day or a version, quietly after the label. */
  note?: string;
}

const moreCard = (
  item: { link: string; text: string; title: string },
  all: string,
  links: readonly MoreLink[]
): Markup => html`
  <li class="more-card">
    <h3>${item.title}</h3>
    <p>${item.text}</p>
    ${
      links.length > 0
        ? html`<ul class="more-links">
            ${links.map(
              (link) =>
                html`<li>
                  <a href="${link.href}">${link.label}</a>
                  ${link.note ? html`<span>${link.note}</span>` : null}
                </li>`
            )}
          </ul>`
        : null
    }
    <a class="more-all" href="${all}">${item.link}</a>
  </li>
`;

/**
 * Where the site goes on after the app: the newest guides, a few pages of
 * the lexicon, the latest versions and the topics of the questions.
 */
const more = (text: SiteText, locale: SiteLocale, news: News): Markup => {
  const path = (page: PageId): string => pagePath(locale, page);
  const articles = articleEntries(text)
    .slice(0, MORE_LINKS)
    .map((entry) => ({ href: path(entry.id), label: entry.title }));
  const terms = MORE_TERMS.map((id) => ({
    href: path(id),
    label: text.glossary.pages[id].title,
  }));
  const versions = newsEntries(news)
    .filter(hasPage)
    .filter((entry) => entry.date !== undefined)
    .slice(0, MORE_LINKS)
    .map((entry) => ({
      href: versionPath(locale, entry.version),
      label: headlineOf(entry, text, locale),
      note: text.news.version.replace("{version}", entry.version),
    }));
  const topics = text.faq.groups.slice(0, MORE_LINKS).map((group) => ({
    href: `${path("faq")}#${group.id}`,
    label: group.title,
  }));
  const { more: words } = text;
  return html`
    <section class="section more" aria-labelledby="more-title">
      <h2 id="more-title">${words.title}</h2>
      <ul class="more-cards">
        ${moreCard(words.guides, path("guides"), articles)}
        ${moreCard(
          {
            ...words.glossary,
            text: words.glossary.text.replace(
              "{count}",
              String(GLOSSARY_IDS.length)
            ),
          },
          path("glossary"),
          terms
        )}
        ${moreCard(words.news, path("news"), versions)}
        ${moreCard(words.faq, path("faq"), topics)}
      </ul>
    </section>
  `;
};

const body = (text: SiteText, locale: SiteLocale, news: News): Markup => html`
  ${hero(text, locale)}
  <section class="showcases" id="${ANCHORS.features}">
    ${text.showcases.map((item) => showcase(item, locale))}
  </section>
  ${videos(text.videos, locale)}
  <section class="band">
    <div class="band-inner">
      <h2>${text.ownership.title}</h2>
      <p class="lead">${text.ownership.lead}</p>
      <ul class="cards cards-two">
        ${text.ownership.items.map((item) => card(item))}
      </ul>
    </div>
  </section>
  <section class="section">
    <h2>${text.facts.title}</h2>
    <ul class="cards">
      ${text.facts.items.map((item) => card(item))}
    </ul>
  </section>
  ${more(text, locale, news)}
  <section class="section" id="${ANCHORS.download}">
    <h2>${text.download.title}</h2>
    <p class="lead">${text.download.intro}</p>
    <div class="downloads">
      ${DOWNLOAD_SYSTEMS.map((system) =>
        guide(system, text.download.guides[system])
      )}
    </div>
    <p class="muted download-note">${text.download.unsigned}</p>
    <p class="download-note">
      <a href="${RELEASES_URL}">${text.download.allReleases}</a>
    </p>
    <aside class="try">
      <div>
        <h3>${text.download.browser.title}</h3>
        <p>${text.download.browser.text}</p>
      </div>
      <a class="button button-quiet" href="${WEB_APP_URL}"
        >${text.download.browser.link}</a
      >
    </aside>
  </section>
`;

/**
 * What the home page tells search engines about itself: the site, and the
 * app with its systems and downloads. No price is named while there is none.
 */
const structured = (text: SiteText, locale: SiteLocale): object => ({
  "@context": "https://schema.org",
  "@graph": [
    {
      "@id": `${SITE_ORIGIN}/#website`,
      "@type": "WebSite",
      inLanguage: [...SITE_LOCALES],
      name: "Urahn",
      publisher: { "@id": `${SITE_ORIGIN}/#organization` },
      url: `${SITE_ORIGIN}/`,
    },
    {
      "@id": `${SITE_ORIGIN}/#organization`,
      "@type": "Organization",
      logo: `${SITE_ORIGIN}/apple-touch-icon.png`,
      name: "Urahn",
      sameAs: CHANNEL_IDS.map((channel) => CHANNELS[channel]),
      url: `${SITE_ORIGIN}/`,
    },
    {
      "@id": `${SITE_ORIGIN}/#app`,
      "@type": "SoftwareApplication",
      applicationCategory: "LifestyleApplication",
      applicationSubCategory: "Genealogy",
      description: text.meta.description,
      downloadUrl: DOWNLOAD_SYSTEMS.map(
        (system) => STORE_LINKS[system] ?? DOWNLOADS[system]
      ),
      image: `${SITE_ORIGIN}${socialImagePath(locale)}`,
      inLanguage: [...APP_LOCALES],
      installUrl: WEB_APP_URL,
      name: "Urahn",
      operatingSystem: DOWNLOAD_SYSTEMS.map(
        (system) => SYSTEM_NAMES[system]
      ).join(", "),
      screenshot: `${SITE_ORIGIN}${shotUrl("tree", locale)}`,
      url: `${SITE_ORIGIN}${pagePath(locale, "home")}`,
    },
    ...videosIn(locale).map((id) =>
      videoData(id, text.videos.items[id], locale)
    ),
  ],
});

export const homePage =
  (news: News) =>
  (text: SiteText, locale: SiteLocale): PageContent => ({
    body: body(text, locale, news),
    description: text.meta.description,
    structured: structured(text, locale),
    title: titled(text.meta.title),
  });
