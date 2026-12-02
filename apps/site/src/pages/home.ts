import type {
  Feature,
  InstallGuide,
  Showcase,
  SiteLocale,
  SiteText,
} from "../content/types";
import { html } from "../html";
import type { Markup } from "../html";
import { DOWNLOADS, RELEASES_URL, WEB_APP_URL } from "../links";
import type { DownloadSystem } from "../links";

const SHOT_WIDTH = 1920;
const SHOT_HEIGHT = 1200;

/** A screenshot in a window frame; the dark one where the system is dark. */
const shot = (
  name: Showcase["shot"],
  locale: SiteLocale,
  alt: string,
  eager = false
): Markup => html`
  <picture class="shot">
    <source
      srcset="/shots/${name}-${locale}-dark.webp"
      media="(prefers-color-scheme: dark)"
      type="image/webp"
    />
    <img
      src="/shots/${name}-${locale}-light.webp"
      width="${SHOT_WIDTH}"
      height="${SHOT_HEIGHT}"
      alt="${alt}"
      loading="${eager ? "eager" : "lazy"}"
      fetchpriority="${eager ? "high" : "auto"}"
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
      ${downloadButton("mac", text.download.guides.mac)}
      ${downloadButton("windows", text.download.guides.windows)}
    </div>
    <p class="hero-note">
      ${text.hero.note}
      <a href="${WEB_APP_URL}">${text.hero.browser}</a>
    </p>
    ${shot("tree", locale, text.hero.shotAlt, true)}
  </section>
`;

const showcase = (item: Showcase, locale: SiteLocale): Markup => html`
  <article class="showcase">
    <div class="showcase-text">
      <h2>${item.title}</h2>
      <p>${item.text}</p>
    </div>
    ${shot(item.shot, locale, item.alt)}
  </article>
`;

const card = (item: Feature): Markup => html`
  <li class="card">
    <h3>${item.title}</h3>
    <p>${item.text}</p>
  </li>
`;

const guide = (system: DownloadSystem, item: InstallGuide): Markup => html`
  <article class="download-card" data-system="${system}">
    <h3>${item.system}</h3>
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

export const home = (text: SiteText, locale: SiteLocale): Markup => html`
  ${hero(text, locale)}
  <section class="showcases" id="funktionen">
    ${text.showcases.map((item) => showcase(item, locale))}
  </section>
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
  <section class="section" id="download">
    <h2>${text.download.title}</h2>
    <p class="lead">${text.download.intro}</p>
    <div class="downloads">
      ${guide("mac", text.download.guides.mac)}
      ${guide("windows", text.download.guides.windows)}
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
