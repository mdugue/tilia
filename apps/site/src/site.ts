import { de } from "./content/de";
import { en } from "./content/en";
import { SITE_LOCALES } from "./content/types";
import type { SiteLocale, SiteText } from "./content/types";
import { homePage } from "./pages/home";
import { faqPage, pressPage } from "./pages/info";
import { layout } from "./pages/layout";
import type { Assets, PageContent } from "./pages/layout";
import { imprintPage, notFoundPage, privacyPage } from "./pages/legal";
import { ADDRESSES, PAGE_IDS, alternates } from "./routes";
import type { PageId } from "./routes";

export const TEXTS: Readonly<Record<SiteLocale, SiteText>> = { de, en };

/** The hosting serves the page for a missing address in one language. */
const NOT_FOUND_LOCALE: SiteLocale = "de";

/** What each page of `ADDRESSES` shows. */
const PAGES: Readonly<
  Record<PageId, (text: SiteText, locale: SiteLocale) => PageContent>
> = {
  home: homePage,
  faq: faqPage,
  press: pressPage,
  imprint: imprintPage,
  privacy: privacyPage,
};

/** A file of the finished site: path below the output folder and content. */
export interface SiteFile {
  content: string;
  path: string;
}

/** Every address with its other languages, so they are found together. */
const sitemap = (): string => {
  const urls = PAGE_IDS.flatMap((page) => {
    const links = alternates(ADDRESSES[page])
      .map(
        ({ href, hreflang }) =>
          `<xhtml:link rel="alternate" hreflang="${hreflang}" href="${href}"/>`
      )
      .join("");
    return alternates(ADDRESSES[page])
      .filter(({ hreflang }) => hreflang !== "x-default")
      .map(({ href }) => `<url><loc>${href}</loc>${links}</url>`);
  });
  return `<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9" xmlns:xhtml="http://www.w3.org/1999/xhtml">${urls.join("")}</urlset>\n`;
};

/** Every page in every language, the page for a missing address, the sitemap. */
export const buildSite = (assets: Assets): SiteFile[] => {
  const pages = SITE_LOCALES.flatMap((locale) =>
    PAGE_IDS.map((page): SiteFile => {
      const address = ADDRESSES[page];
      const text = TEXTS[locale];
      return {
        content: layout({
          ...PAGES[page](text, locale),
          address,
          assets,
          locale,
          text,
        }),
        path: `${address[locale].slice(1)}index.html`,
      };
    })
  );
  const text = TEXTS[NOT_FOUND_LOCALE];
  return [
    ...pages,
    {
      content: layout({
        ...notFoundPage(text, NOT_FOUND_LOCALE),
        assets,
        locale: NOT_FOUND_LOCALE,
        text,
      }),
      path: "404.html",
    },
    { content: sitemap(), path: "sitemap.xml" },
  ];
};
