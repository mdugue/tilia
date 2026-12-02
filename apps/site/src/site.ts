import { de } from "./content/de";
import { en } from "./content/en";
import { SITE_LOCALES } from "./content/types";
import type { SiteLocale, SiteText } from "./content/types";
import type { Markup } from "./html";
import { SITE_ORIGIN } from "./links";
import { OPERATOR } from "./operator";
import type { Operator } from "./operator";
import { home } from "./pages/home";
import { layout } from "./pages/layout";
import type { Assets } from "./pages/layout";
import { imprint, privacy } from "./pages/legal";
import { PAGES, pagePath } from "./routes";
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
    return `${text.imprint.title} · Urahn`;
  }
  if (page === "privacy") {
    return `${text.privacy.title} · Urahn`;
  }
  return text.meta.title;
};

const sitemap = (): string => {
  const urls = SITE_LOCALES.flatMap((locale) =>
    PAGES.map(
      (page) => `<url><loc>${SITE_ORIGIN}${pagePath(locale, page)}</loc></url>`
    )
  );
  return `<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">${urls.join("")}</urlset>\n`;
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
          description: text.meta.description,
          locale,
          page,
          text,
          title: title(page, text),
        }),
        path: `${pagePath(locale, page).slice(1)}index.html`,
      });
    }
  }
  files.push({ content: sitemap(), path: "sitemap.xml" });
  return files;
};
