import type { SiteLocale, SiteText } from "../content/types";
import { html, trusted } from "../html";
import type { Markup } from "../html";
import { SITE_ORIGIN, WEB_APP_URL } from "../links";
import { otherLocale, pagePath, socialImagePath } from "../routes";
import type { PageId } from "../routes";

export interface Assets {
  /** The whole style sheet; it is small enough to travel with the page. */
  css: string;
  /** Marks the visitor's system on `<html>` before the page is painted. */
  script: string;
}

export interface PageInput {
  assets: Assets;
  body: Markup;
  description: string;
  /** Kept out of search results (the page for a missing address). */
  hidden?: boolean;
  locale: SiteLocale;
  page: PageId;
  /** Data for search engines (schema.org), where a page has some. */
  structured?: object;
  text: SiteText;
  title: string;
}

const IMAGE_WIDTH = 1200;
const IMAGE_HEIGHT = 630;
const CLOSING_TAG = /</gu;

/** JSON inside a script element must not be able to end it. */
const jsonLd = (data: object): Markup =>
  trusted(
    `<script type="application/ld+json">${JSON.stringify(data).replaceAll(CLOSING_TAG, "\\u003c")}</script>`
  );

/** Where a page lives and what a shared link to it shows. */
const addressTags = ({
  description,
  locale,
  page,
  text,
  title,
}: PageInput): Markup => {
  const other = otherLocale(locale);
  const url = `${SITE_ORIGIN}${pagePath(locale, page)}`;
  const image = `${SITE_ORIGIN}${socialImagePath(locale)}`;
  return html`
    <link rel="canonical" href="${url}" />
    <link rel="alternate" hreflang="${locale}" href="${url}" />
    <link
      rel="alternate"
      hreflang="${other}"
      href="${SITE_ORIGIN}${pagePath(other, page)}"
    />
    <link
      rel="alternate"
      hreflang="x-default"
      href="${SITE_ORIGIN}${pagePath("en", page)}"
    />
    <meta property="og:type" content="website" />
    <meta property="og:site_name" content="Urahn" />
    <meta property="og:title" content="${title}" />
    <meta property="og:description" content="${description}" />
    <meta property="og:url" content="${url}" />
    <meta property="og:locale" content="${text.meta.locale}" />
    <meta property="og:image" content="${image}" />
    <meta property="og:image:type" content="image/png" />
    <meta property="og:image:width" content="${IMAGE_WIDTH}" />
    <meta property="og:image:height" content="${IMAGE_HEIGHT}" />
    <meta property="og:image:alt" content="${text.meta.imageAlt}" />
    <meta name="twitter:card" content="summary_large_image" />
    <meta name="twitter:title" content="${title}" />
    <meta name="twitter:description" content="${description}" />
    <meta name="twitter:image" content="${image}" />
    <meta name="twitter:image:alt" content="${text.meta.imageAlt}" />
  `;
};

/**
 * The Urahn mark: two growth rings and a core, each one step stronger than
 * the one around it (geometry of `packages/ui/src/brand/mark.ts`).
 */
export const mark = (className: string): Markup => html`
  <svg class="${className}" viewBox="0 0 64 64" fill="none" aria-hidden="true">
    <circle cx="32" cy="32" r="21.5" stroke-width="8" class="mark-outer" />
    <circle cx="32" cy="37" r="12.5" stroke-width="8" class="mark-inner" />
    <circle cx="32" cy="42" r="7.5" class="mark-core" />
  </svg>
`;

const header = (
  { locale, page, text }: PageInput,
  homePath: string
): Markup => {
  const other = otherLocale(locale);
  return html`
    <header class="site-header">
      <a class="brand" href="${homePath}" aria-label="${text.nav.home}">
        ${mark("brand-mark")}
        <span class="brand-name">Urahn</span>
      </a>
      <nav aria-label="${text.nav.main}">
        <ul class="nav-list">
          <li class="nav-wide">
            <a href="${homePath}#funktionen">${text.nav.features}</a>
          </li>
          <li class="nav-wide">
            <a href="${homePath}#download">${text.nav.download}</a>
          </li>
          <li>
            <a
              href="${pagePath(other, page)}"
              hreflang="${other}"
              lang="${other}"
              >${text.nav.otherLanguage}</a
            >
          </li>
          <li>
            <a class="button button-quiet" href="${WEB_APP_URL}"
              >${text.nav.openApp}</a
            >
          </li>
        </ul>
      </nav>
    </header>
  `;
};

const footer = ({ locale, text }: PageInput, homePath: string): Markup => html`
  <footer class="site-footer">
    <a class="brand" href="${homePath}" aria-label="${text.nav.home}">
      ${mark("brand-mark")}
      <span class="brand-name">Urahn</span>
    </a>
    <p class="footer-tagline">${text.footer.tagline}</p>
    <ul class="footer-links">
      <li>
        <a href="${pagePath(locale, "imprint")}">${text.footer.imprint}</a>
      </li>
      <li>
        <a href="${pagePath(locale, "privacy")}">${text.footer.privacy}</a>
      </li>
    </ul>
  </footer>
`;

export const layout = (input: PageInput): string => {
  const { assets, body, description, locale, text, title } = input;
  const homePath = pagePath(locale, "home");
  const document = html`<!doctype html>
    <html lang="${locale}">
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
          input.hidden
            ? html`<meta name="robots" content="noindex" />`
            : addressTags(input)
        }
        ${input.structured ? jsonLd(input.structured) : null}
        <link rel="icon" href="/favicon.ico" sizes="32x32" />
        <link rel="icon" href="/favicon.svg" type="image/svg+xml" />
        <link rel="apple-touch-icon" href="/apple-touch-icon.png" />
        <link
          rel="preload"
          href="/fonts/bricolage-grotesque-latin-opsz-normal.woff2"
          as="font"
          type="font/woff2"
          crossorigin
        />
        <style>
          ${trusted(assets.css)}
        </style>
        <script>
          ${trusted(assets.script)};
        </script>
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
