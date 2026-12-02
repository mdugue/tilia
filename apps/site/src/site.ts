import { de } from "./content/de";
import { en } from "./content/en";
import { SITE_LOCALES } from "./content/types";
import type { SiteLocale, SiteText } from "./content/types";
import type { Markup } from "./html";
import { DOWNLOADS, SITE_ORIGIN, WEB_APP_URL } from "./links";
import { OPERATOR } from "./operator";
import type { Operator } from "./operator";
import { home } from "./pages/home";
import { layout } from "./pages/layout";
import type { Assets } from "./pages/layout";
import { imprint, notFound, privacy } from "./pages/legal";
import { PAGES, otherLocale, pagePath, socialImagePath } from "./routes";
import type { PageId } from "./routes";

export const TEXTS: Readonly<Record<SiteLocale, SiteText>> = { de, en };

/** A file of the finished site: path below the output folder and content. */
export interface SiteFile {
  content: string;
  path: string;
}

const body = (
  page: PageId,
  text: SiteText,
  locale: SiteLocale,
  operator: Operator
): Markup => {
  if (page === "imprint") {
    return imprint(text, locale, operator);
  }
  if (page === "privacy") {
    return privacy(text, locale, operator);
  }
  return home(text, locale);
};

const title = (page: PageId, text: SiteText): string => {
  if (page === "imprint") {
    return `${text.imprint.title} – Urahn`;
  }
  if (page === "privacy") {
    return `${text.privacy.title} – Urahn`;
  }
  return text.meta.title;
};

const description = (page: PageId, text: SiteText): string => {
  if (page === "imprint") {
    return text.imprint.description;
  }
  if (page === "privacy") {
    return text.privacy.description;
  }
  return text.meta.description;
};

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
      downloadUrl: [DOWNLOADS.mac, DOWNLOADS.windows],
      image: `${SITE_ORIGIN}${socialImagePath(locale)}`,
      inLanguage: ["de", "en", "es", "fr", "pt"],
      installUrl: WEB_APP_URL,
      name: "Urahn",
      operatingSystem: "macOS, Windows",
      screenshot: `${SITE_ORIGIN}/shots/tree-${locale}-light.webp`,
      url: `${SITE_ORIGIN}${pagePath(locale, "home")}`,
    },
  ],
});

const alternate = (locale: SiteLocale, page: PageId): string =>
  `<xhtml:link rel="alternate" hreflang="${locale}" href="${SITE_ORIGIN}${pagePath(locale, page)}"/>`;

/** Every page with its other language, so both are found together. */
const sitemap = (): string => {
  const urls = SITE_LOCALES.flatMap((locale) =>
    PAGES.map(
      (page) =>
        `<url><loc>${SITE_ORIGIN}${pagePath(locale, page)}</loc>${alternate(locale, page)}${alternate(otherLocale(locale), page)}</url>`
    )
  );
  return `<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9" xmlns:xhtml="http://www.w3.org/1999/xhtml">${urls.join("")}</urlset>\n`;
};

/** Every page in every language, plus the sitemap. */
export const buildSite = (
  assets: Assets,
  operator: Operator = OPERATOR
): SiteFile[] => {
  const files: SiteFile[] = [];
  for (const locale of SITE_LOCALES) {
    const text = TEXTS[locale];
    for (const page of PAGES) {
      files.push({
        content: layout({
          assets,
          body: body(page, text, locale, operator),
          description: description(page, text),
          locale,
          page,
          structured: page === "home" ? structured(text, locale) : undefined,
          text,
          title: title(page, text),
        }),
        path: `${pagePath(locale, page).slice(1)}index.html`,
      });
    }
  }
  // The hosting serves this for every address that does not exist. German,
  // like the home page at the root.
  files.push(
    {
      content: layout({
        assets,
        body: notFound(de, pagePath("de", "home")),
        description: de.notFound.text,
        hidden: true,
        locale: "de",
        page: "home",
        text: de,
        title: `${de.notFound.title} – Urahn`,
      }),
      path: "404.html",
    },
    { content: sitemap(), path: "sitemap.xml" }
  );
  return files;
};
