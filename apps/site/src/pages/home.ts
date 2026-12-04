import { SITE_LOCALES } from "../content/types";
import type {
  Feature,
  InstallGuide,
  Showcase,
  SiteLocale,
  SiteText,
} from "../content/types";
import { html } from "../html";
import type { Markup } from "../html";
import {
  APP_LOCALES,
  DOWNLOADS,
  DOWNLOAD_SYSTEMS,
  RELEASES_URL,
  SITE_ORIGIN,
  SYSTEM_NAMES,
  VIDEO,
  WEB_APP_URL,
} from "../links";
import type { DownloadSystem } from "../links";
import { ANCHORS, pagePath, socialImagePath } from "../routes";
import type { PageContent } from "./layout";

const SHOT_WIDTH = 1920;
const SHOT_HEIGHT = 1200;
/** The smaller copy of every screenshot, for narrow and 1x screens. */
const SHOT_SMALL = 960;
/** How wide a screenshot is shown: the hero fills the page, the others 8/13. */
const SIZES = {
  hero: "(min-width: 75rem) 70rem, 92vw",
  showcase: "(min-width: 56rem) min(43rem, 57vw), 92vw",
} as const;

/** A picture in two widths: `<base>.webp` and the smaller `<base>-<small>.webp`. */
const imageSet = (base: string, small: number, large: number): string =>
  `${base}-${small}.webp ${small}w, ${base}.webp ${large}w`;

const shotSet = (name: string): string =>
  imageSet(`/shots/${name}`, SHOT_SMALL, SHOT_WIDTH);

/** A screenshot in a window frame; the dark one where the system is dark. */
const shot = (
  name: Showcase["shot"],
  locale: SiteLocale,
  alt: string,
  place: keyof typeof SIZES
): Markup => html`
  <picture class="shot">
    <source
      srcset="${shotSet(`${name}-${locale}-dark`)}"
      sizes="${SIZES[place]}"
      media="(prefers-color-scheme: dark)"
      type="image/webp"
    />
    <img
      src="/shots/${name}-${locale}-light.webp"
      srcset="${shotSet(`${name}-${locale}-light`)}"
      sizes="${SIZES[place]}"
      width="${SHOT_WIDTH}"
      height="${SHOT_HEIGHT}"
      alt="${alt}"
      loading="${place === "hero" ? "eager" : "lazy"}"
      fetchpriority="${place === "hero" ? "high" : "auto"}"
      decoding="async"
    />
  </picture>
`;

const downloadButton = (system: DownloadSystem, guide: InstallGuide): Markup =>
  html`<a
    class="button button-primary"
    data-system="${system}"
    href="${DOWNLOADS[system]}"
    >${guide.button}</a
  >`;

const RING_COUNT = 9;
const RING_BOX = 600;
const RING_OUTER = 288;
const RING_STEP = 31;
const RING_WIDTH = 15;
/** How far a ring drops for every unit it is smaller, as in the mark. */
const RING_DROP = 10 / 18;

/**
 * The mark's growth rings, grown to nine: one for each generation of the
 * family in the screenshots. Each ring rests on the lower inside edge of
 * the one around it and is a step darker.
 */
const rings = (): Markup => html`
  <svg
    class="hero-rings"
    viewBox="0 0 ${RING_BOX} ${RING_BOX}"
    fill="none"
    aria-hidden="true"
  >
    ${Array.from({ length: RING_COUNT }, (_, index) => {
      const radius = RING_OUTER - index * RING_STEP;
      const cy = RING_BOX / 2 + (RING_OUTER - radius) * RING_DROP;
      return html`<circle
        cx="${RING_BOX / 2}"
        cy="${Math.round(cy)}"
        r="${radius}"
        stroke-width="${RING_WIDTH}"
        style="--ring: ${index}"
      />`;
    })}
  </svg>
`;

const hero = (text: SiteText, locale: SiteLocale): Markup => html`
  <section class="hero">
    ${rings()}
    <h1>${text.hero.title}</h1>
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

const POSTER_WIDTH = 1280;
const POSTER_HEIGHT = 720;
const POSTER_SMALL = 640;

/**
 * The tutorial as its own poster, a link to YouTube. The page script turns a
 * click into the player (`client.ts`); nothing comes from YouTube before.
 */
const video = (text: SiteText["video"]): Markup => html`
  <section class="section">
    <h2>${text.title}</h2>
    <p class="lead">${text.lead}</p>
    <a
      class="shot video"
      href="${VIDEO.watch}"
      data-embed="${VIDEO.embed}"
      data-title="${text.title}"
    >
      <img
        src="${VIDEO.poster}.webp"
        srcset="${imageSet(VIDEO.poster, POSTER_SMALL, POSTER_WIDTH)}"
        sizes="${SIZES.hero}"
        width="${POSTER_WIDTH}"
        height="${POSTER_HEIGHT}"
        alt="${text.alt}"
        loading="lazy"
        decoding="async"
      />
      <span class="button button-primary video-play">${text.play}</span>
    </a>
    <p class="muted video-note">${text.note}</p>
  </section>
`;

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
    ${downloadButton(system, item)}
    <details>
      <summary>${item.stepsTitle}</summary>
      <ol>
        ${item.steps.map((step) => html`<li>${step}</li>`)}
      </ol>
    </details>
  </article>
`;

const body = (text: SiteText, locale: SiteLocale): Markup => html`
  ${hero(text, locale)}
  <section class="showcases" id="${ANCHORS.features}">
    ${text.showcases.map((item) => showcase(item, locale))}
  </section>
  ${video(text.video)}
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
      url: `${SITE_ORIGIN}/`,
    },
    {
      "@id": `${SITE_ORIGIN}/#app`,
      "@type": "SoftwareApplication",
      applicationCategory: "LifestyleApplication",
      applicationSubCategory: "Genealogy",
      description: text.meta.description,
      downloadUrl: DOWNLOAD_SYSTEMS.map((system) => DOWNLOADS[system]),
      image: `${SITE_ORIGIN}${socialImagePath(locale)}`,
      inLanguage: [...APP_LOCALES],
      installUrl: WEB_APP_URL,
      name: "Urahn",
      operatingSystem: DOWNLOAD_SYSTEMS.map(
        (system) => SYSTEM_NAMES[system]
      ).join(", "),
      screenshot: `${SITE_ORIGIN}/shots/tree-${locale}-light.webp`,
      url: `${SITE_ORIGIN}${pagePath(locale, "home")}`,
    },
  ],
});

export const homePage = (text: SiteText, locale: SiteLocale): PageContent => ({
  body: body(text, locale),
  description: text.meta.description,
  structured: structured(text, locale),
  title: text.meta.title,
});
