import type { SiteText } from "../content/types";
import { html, trusted } from "../html";
import type { Markup } from "../html";
import {
  CHANNEL_IDS,
  CHANNELS,
  SITE_ORIGIN,
  SUPPORT_URL,
  WEB_APP_URL,
} from "../links";
import type { Channel } from "../links";
import {
  ANCHORS,
  alternates,
  LANGUAGE_NAMES,
  LANGUAGE_TAGS,
  pagePath,
  socialImagePath,
} from "../routes";
import type { Address } from "../routes";
import { SITE_LOCALES } from "../site-locales";
import type { SiteLocale } from "../site-locales";
import { crumbData } from "./crumbs";
import type { CrumbParent } from "./crumbs";

export interface Assets {
  /** The whole style sheet; it is small enough to travel with the page. */
  css: string;
  /** Marks the visitor's system on `<html>` before the page is painted. */
  script: string;
  /** Answers the calculators and companions of the lexicon (`lexicon.ts`). */
  lexicon: string;
}

/** What a page brings itself; the layout adds everything around it. */
export interface PageContent {
  body: Markup;
  description: string;
  /** The address of a feed of the page, for feed readers. */
  feed?: string;
  /** The page has companions of the lexicon that answer in the browser. */
  lexicon?: boolean;
  /** The section the page stands below, for its trail of pages. */
  parent?: CrumbParent;
  /** What a shared link shows in place of the picture of the site, 1200 × 630. */
  shareImage?: { alt: string; path: string };
  /** Data for search engines (schema.org), where a page has some. */
  structured?: object;
  title: string;
}

export interface PageInput extends PageContent {
  /**
   * Where the page lives in each language. A page without an address (the
   * one for a missing address) is kept out of search results.
   */
  address?: Address;
  assets: Assets;
  locale: SiteLocale;
  text: SiteText;
}

const SITE_NAME = "Urahn";
const TITLE_SUFFIX = ` – ${SITE_NAME}`;

/** Page titles end with the name of the site, unless they already name it ("Neu in Urahn"). */
export const titled = (title: string): string =>
  title.includes(SITE_NAME) ? title : `${title}${TITLE_SUFFIX}`;

/** A page title without the name of the site at its end. */
export const untitled = (title: string): string =>
  title.endsWith(TITLE_SUFFIX) ? title.slice(0, -TITLE_SUFFIX.length) : title;

/** The two files nearly every visitor needs: headings and running text. */
const PRELOADED_FONTS = [
  "bricolage-grotesque-latin-opsz-normal.woff2",
  "inter-latin-wght-normal.woff2",
] as const;
const IMAGE_WIDTH = 1200;
const IMAGE_HEIGHT = 630;
const CLOSING_TAG = /</gu;
/**
 * Counts page views (Vercel Web Analytics): no cookies, served by the
 * hosting from the site's own address. The privacy page says what it records.
 */
const VISITS_SCRIPT = "/_vercel/insights/script.js";

/**
 * The page's data for search engines with its trail of pages added: every
 * page with an address has one, except the home page, where every trail
 * starts.
 */
const structuredOf = (input: PageInput): object | undefined => {
  const { address, locale, structured, text, title } = input;
  if (address === undefined || address[locale] === pagePath(locale, "home")) {
    return structured;
  }
  const trail = crumbData(text, locale, input.parent, {
    name: untitled(title),
    path: address[locale],
  });
  if (structured === undefined) {
    return { "@context": "https://schema.org", "@graph": [trail] };
  }
  const fields = new Map<string, unknown>(Object.entries(structured));
  const graph = fields.get("@graph");
  if (Array.isArray(graph)) {
    const entries: unknown[] = graph;
    return { ...structured, "@graph": [...entries, trail] };
  }
  fields.delete("@context");
  return {
    "@context": "https://schema.org",
    "@graph": [Object.fromEntries(fields), trail],
  };
};

/** JSON inside a script element must not be able to end it. */
const jsonLd = (data: object): Markup =>
  trusted(
    `<script type="application/ld+json">${JSON.stringify(data).replaceAll(CLOSING_TAG, "\\u003c")}</script>`
  );

/** Where a page lives and what a shared link to it shows. */
const addressTags = (
  address: Address,
  { description, locale, shareImage, text, title }: PageInput
): Markup => {
  const url = `${SITE_ORIGIN}${address[locale]}`;
  const { alt, path } = shareImage ?? {
    alt: text.meta.imageAlt,
    path: socialImagePath(locale),
  };
  const image = `${SITE_ORIGIN}${path}`;
  return html`
    <link rel="canonical" href="${url}" />
    ${alternates(address).map(
      ({ href, hreflang }) =>
        html`<link rel="alternate" hreflang="${hreflang}" href="${href}" />`
    )}
    <meta property="og:type" content="website" />
    <meta property="og:site_name" content="Urahn" />
    <meta property="og:title" content="${title}" />
    <meta property="og:description" content="${description}" />
    <meta property="og:url" content="${url}" />
    <meta property="og:locale" content="${text.meta.locale}" />
    <meta property="og:image" content="${image}" />
    <meta property="og:image:type" content="image/jpeg" />
    <meta property="og:image:width" content="${IMAGE_WIDTH}" />
    <meta property="og:image:height" content="${IMAGE_HEIGHT}" />
    <meta property="og:image:alt" content="${alt}" />
    <meta name="twitter:card" content="summary_large_image" />
    <meta name="twitter:title" content="${title}" />
    <meta name="twitter:description" content="${description}" />
    <meta name="twitter:image" content="${image}" />
    <meta name="twitter:image:alt" content="${alt}" />
  `;
};

/**
 * The name with the Urahn mark: two growth rings and a core, each one step
 * stronger than the one around it, the outer ring thinner. Drawn for its
 * 28 px, every edge on a whole pixel: `fitMark(11)` of
 * `packages/ui/src/brand/mark.ts`, whose test compares the two.
 */
const brand = (text: SiteText, homePath: string): Markup => html`
  <a class="brand" href="${homePath}" aria-label="${text.nav.home}">
    <svg class="brand-mark" viewBox="0 0 28 28" fill="none" aria-hidden="true">
      <circle cx="14" cy="14" r="10" stroke-width="2" class="mark-outer" />
      <circle cx="14" cy="16" r="5.5" stroke-width="3" class="mark-inner" />
      <circle cx="14" cy="19" r="3" class="mark-core" />
    </svg>
    <span class="brand-name">Urahn</span>
  </a>
`;

/** The sections every page leads to, in the header and in the menu. */
const SECTIONS = ["guides", "glossary", "news", "faq"] as const;
type Section = (typeof SECTIONS)[number];

/**
 * How a link of the header relates to the page it is on: the page itself,
 * a page below it (an article below the guides), or neither.
 */
const currentOf = (
  section: Section,
  { address, locale }: PageInput
): Markup | null => {
  const path = address?.[locale];
  const own = pagePath(locale, section);
  if (path === own) {
    return trusted('aria-current="page"');
  }
  return path?.startsWith(own) ? trusted('aria-current="true"') : null;
};

const sectionLink = (section: Section, input: PageInput): Markup => html`
  <li>
    <a href="${pagePath(input.locale, section)}" ${currentOf(section, input)}
      >${input.text.nav[section]}</a
    >
  </li>
`;

/** Features and download live on the home page, the sections on their own. */
const navLinks = (input: PageInput, homePath: string): Markup => html`
  <li>
    <a href="${homePath}#${ANCHORS.features}">${input.text.nav.features}</a>
  </li>
  ${SECTIONS.map((section) => sectionLink(section, input))}
  <li>
    <a href="${homePath}#${ANCHORS.download}">${input.text.nav.download}</a>
  </li>
`;

const MENU_ID = "menu";

/** The same page in every language, the current one marked. */
const languageLinks = ({ address, locale }: PageInput): Markup =>
  html`${SITE_LOCALES.map(
    (other) =>
      html`<li>
        <a
          href="${address?.[other] ?? pagePath(other, "home")}"
          hreflang="${LANGUAGE_TAGS[other]}"
          lang="${LANGUAGE_TAGS[other]}"
          ${other === locale ? trusted('aria-current="page"') : null}
          >${LANGUAGE_NAMES[other]}</a
        >
      </li>`
  )}`;

/**
 * The languages in the header: the current one, which opens the others.
 * A `<details>` needs no script; the script only closes it on a click
 * elsewhere.
 */
const languageMenu = (input: PageInput): Markup => html`
  <details class="languages">
    <summary aria-label="${input.text.nav.language}">
      <svg viewBox="0 0 24 24" width="18" height="18" aria-hidden="true">
        <circle
          cx="12"
          cy="12"
          r="8.5"
          fill="none"
          stroke="currentColor"
          stroke-width="1.5"
        />
        <path
          d="M3.5 12h17M12 3.5c2.4 2.6 3.5 5.4 3.5 8.5s-1.1 5.9-3.5 8.5M12 3.5C9.6 6.1 8.5 8.9 8.5 12s1.1 5.9 3.5 8.5"
          fill="none"
          stroke="currentColor"
          stroke-width="1.5"
        />
      </svg>
      <span>${LANGUAGE_NAMES[input.locale]}</span>
    </summary>
    <ul>
      ${languageLinks(input)}
    </ul>
  </details>
`;

/**
 * The menu of small screens: a sheet from the side with the same links as
 * the header. It is a popover, so it opens, closes on Escape or a click
 * beside it, and needs no script.
 */
const menu = (input: PageInput, homePath: string): Markup => html`
  <div class="sheet" id="${MENU_ID}" popover>
    <div class="sheet-head">
      ${brand(input.text, homePath)}
      <button
        class="sheet-close"
        type="button"
        popovertarget="${MENU_ID}"
        popovertargetaction="hide"
        aria-label="${input.text.nav.menuClose}"
      >
        <svg viewBox="0 0 24 24" width="20" height="20" aria-hidden="true">
          <path
            d="M6 6l12 12M18 6 6 18"
            stroke="currentColor"
            stroke-width="1.75"
            stroke-linecap="round"
          />
        </svg>
      </button>
    </div>
    <nav aria-label="${input.text.nav.main}">
      <ul class="sheet-links">
        ${navLinks(input, homePath)}
      </ul>
    </nav>
    <div class="sheet-foot">
      <a class="button button-primary" href="${WEB_APP_URL}"
        >${input.text.nav.openApp}</a
      >
      <ul class="sheet-languages" aria-label="${input.text.nav.language}">
        ${languageLinks(input)}
      </ul>
    </div>
  </div>
`;

const header = (input: PageInput, homePath: string): Markup => html`
  <header class="site-header">
    ${brand(input.text, homePath)}
    <nav class="nav-main" aria-label="${input.text.nav.main}">
      <ul class="nav-list">
        ${navLinks(input, homePath)}
      </ul>
    </nav>
    <div class="nav-tools">
      ${languageMenu(input)}
      <a class="button button-quiet" href="${WEB_APP_URL}"
        >${input.text.nav.openApp}</a
      >
      <button
        class="menu-button"
        type="button"
        popovertarget="${MENU_ID}"
        aria-label="${input.text.nav.menu}"
      >
        <svg viewBox="0 0 24 24" width="20" height="20" aria-hidden="true">
          <path
            d="M4 8h16M4 16h16"
            stroke="currentColor"
            stroke-width="1.75"
            stroke-linecap="round"
          />
        </svg>
      </button>
    </div>
    ${menu(input, homePath)}
  </header>
`;

/** Simple marks of the services, drawn in the text colour. */
const CHANNEL_ICONS: Readonly<Record<Channel, string>> = {
  bluesky:
    '<path transform="translate(2 3.2) scale(0.0333)" fill="currentColor" d="M135.7 44c66.5 49.9 138 151.1 164.3 205.5C326.3 195.2 397.8 94 464.3 44c48-36 125.7-63.9 125.7 24.8 0 17.7-10.2 148.8-16.1 170.1-20.7 74-96.1 92.9-163.2 81.4 117.3 20 147.1 86.1 82.7 152.2-122.4 125.6-175.9-31.5-189.6-71.8-2.5-7.4-3.7-10.8-3.7-7.9 0-2.9-1.2.5-3.7 7.9-13.7 40.3-67.2 197.4-189.6 71.8-64.4-66.1-34.6-132.3 82.7-152.2-67.1 11.4-142.5-7.4-163.2-81.4C10.2 217.7 0 86.6 0 68.9 0-19.8 77.7 8 125.7 44z"/>',
  instagram:
    '<rect x="3" y="3" width="18" height="18" rx="5" fill="none" stroke="currentColor" stroke-width="1.75"/><circle cx="12" cy="12" r="4" fill="none" stroke="currentColor" stroke-width="1.75"/><circle cx="17.3" cy="6.7" r="1.1" fill="currentColor"/>',
  x: '<path d="M4 4h4.6L20 20h-4.6z" fill="currentColor"/><path d="M19.4 4 4.6 20" stroke="currentColor" stroke-width="1.75"/>',
  youtube:
    '<rect x="2" y="5" width="20" height="14" rx="4" fill="none" stroke="currentColor" stroke-width="1.75"/><path d="M10 9.2v5.6l4.8-2.8z" fill="currentColor"/>',
};

const channels = (text: SiteText): Markup => html`
  <ul class="footer-channels" aria-label="${text.channels.label}">
    ${CHANNEL_IDS.map(
      (channel) =>
        html`<li>
          <a
            href="${CHANNELS[channel]}"
            rel="me"
            aria-label="${text.channels[channel]}"
            ><svg viewBox="0 0 24 24" width="20" height="20" aria-hidden="true">
              ${trusted(CHANNEL_ICONS[channel])}
            </svg></a
          >
        </li>`
    )}
  </ul>
`;

const footerLink = (href: string, label: string): Markup =>
  html`<li><a href="${href}">${label}</a></li>`;

/** Every page of the site that is not an article, in three groups. */
const footer = ({ locale, text }: PageInput, homePath: string): Markup => html`
  <footer class="site-footer">
    <div class="footer-about">
      ${brand(text, homePath)}
      <p class="footer-tagline">${text.hero.title}</p>
      ${channels(text)}
    </div>
    <div class="footer-groups">
      <section aria-labelledby="footer-product">
        <h2 id="footer-product">${text.footer.product}</h2>
        <ul>
          ${footerLink(`${homePath}#${ANCHORS.features}`, text.nav.features)}
          ${footerLink(`${homePath}#${ANCHORS.download}`, text.nav.download)}
          ${footerLink(pagePath(locale, "news"), text.news.title)}
          ${footerLink(pagePath(locale, "press"), text.press.title)}
          <li><a href="${SUPPORT_URL}" rel="noopener">${text.support}</a></li>
        </ul>
      </section>
      <section aria-labelledby="footer-read">
        <h2 id="footer-read">${text.footer.read}</h2>
        <ul>
          ${footerLink(pagePath(locale, "guides"), text.guides.title)}
          ${footerLink(pagePath(locale, "glossary"), text.glossary.nav)}
          ${footerLink(
            pagePath(locale, "compareLocal"),
            text.comparisons.items.compareLocal.nav
          )}
          ${footerLink(
            pagePath(locale, "compareOnline"),
            text.comparisons.items.compareOnline.nav
          )}
          ${footerLink(pagePath(locale, "faq"), text.faq.title)}
        </ul>
      </section>
      <section aria-labelledby="footer-legal">
        <h2 id="footer-legal">${text.footer.legal}</h2>
        <ul>
          ${footerLink(pagePath(locale, "imprint"), text.imprint.title)}
          ${footerLink(pagePath(locale, "privacy"), text.privacy.title)}
        </ul>
      </section>
    </div>
  </footer>
`;

export const layout = (input: PageInput): string => {
  const { assets, body, description, locale, text, title } = input;
  const homePath = pagePath(locale, "home");
  const structured = structuredOf(input);
  const document = html`<!doctype html>
    <html lang="${LANGUAGE_TAGS[locale]}">
      <head>
        <meta charset="UTF-8" />
        <meta name="viewport" content="width=device-width, initial-scale=1" />
        <title>${title}</title>
        <meta name="description" content="${description}" />
        <meta name="color-scheme" content="light dark" />
        <meta
          name="theme-color"
          content="#f6f5f2"
          media="(prefers-color-scheme: light)"
        />
        <meta
          name="theme-color"
          content="#0f0f0e"
          media="(prefers-color-scheme: dark)"
        />
        ${
          input.address
            ? addressTags(input.address, input)
            : html`<meta name="robots" content="noindex" />`
        }
        ${structured ? jsonLd(structured) : null}
        ${
          input.feed
            ? html`<link
                rel="alternate"
                type="application/atom+xml"
                title="${text.news.feed.title}"
                href="${input.feed}"
              />`
            : null
        }
        <link rel="icon" href="/favicon.ico" sizes="32x32" />
        <link rel="icon" href="/favicon.svg" type="image/svg+xml" />
        <link rel="apple-touch-icon" href="/apple-touch-icon.png" />
        ${PRELOADED_FONTS.map(
          (font) =>
            html`<link
              rel="preload"
              href="/fonts/${font}"
              as="font"
              type="font/woff2"
              crossorigin
            />`
        )}
        <style>
          ${trusted(assets.css)}
        </style>
        <script>
          ${trusted(assets.script)};
        </script>
        ${
          input.lexicon
            ? html`<script>
                ${trusted(assets.lexicon)};
              </script>`
            : null
        }
        <script defer src="${VISITS_SCRIPT}"></script>
      </head>
      <body>
        <a class="skip-link" href="#inhalt">${text.nav.skip}</a>
        ${header(input, homePath)}
        <main id="inhalt">${body}</main>
        ${footer(input, homePath)}
      </body>
    </html>`;
  return `${document.markup.trim()}\n`;
};
