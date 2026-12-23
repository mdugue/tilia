import { NO_NEWS } from "./changes";
import type { News } from "./changes";
import { de } from "./content/de";
import { en } from "./content/en";
import { es } from "./content/es";
import { fr } from "./content/fr";
import { pt } from "./content/pt";
import type { SiteText } from "./content/types";
import { newsFeed } from "./feed";
import { GEDCOM_EXTENSIONS, GEDCOM_EXTENSIONS_PATH } from "./gedcom";
import { SITE_ORIGIN } from "./links";
import { feedPath, hasPage, newsEntries, versionAddress } from "./news";
import {
  GEDCOM_LOCALE,
  extensionIndexPage,
  extensionPage,
  extensionPath,
} from "./pages/gedcom";
import { glossaryPage } from "./pages/glossary";
import {
  comparisonPage,
  explainerPage,
  guidePage,
  guidesPage,
} from "./pages/guides";
import { homePage } from "./pages/home";
import { faqPage, pressPage } from "./pages/info";
import { layout } from "./pages/layout";
import type { Assets, PageContent } from "./pages/layout";
import { imprintPage, notFoundPage, privacyPage } from "./pages/legal";
import { newsPage, versionPage } from "./pages/news";
import { termPage } from "./pages/term-page";
import { ADDRESSES, LANGUAGE_NAMES, PAGE_IDS, alternates } from "./routes";
import type { Address, PageId } from "./routes";
import { SITE_LOCALES } from "./site-locales";
import type { SiteLocale } from "./site-locales";

export const TEXTS: Readonly<Record<SiteLocale, SiteText>> = {
  de,
  en,
  es,
  fr,
  pt,
};

/** The hosting serves the page for a missing address in one language. */
const NOT_FOUND_LOCALE: SiteLocale = "de";

/** What each page of `ADDRESSES` shows; the page of changes reads `news`. */
const pages = (
  news: News
): Readonly<
  Record<PageId, (text: SiteText, locale: SiteLocale) => PageContent>
> => ({
  home: homePage(news),
  faq: faqPage,
  guides: guidesPage,
  openGedcom: guidePage("openGedcom"),
  ancestry: guidePage("ancestry"),
  myHeritage: guidePage("myHeritage"),
  compareLocal: comparisonPage("compareLocal"),
  compareOnline: comparisonPage("compareOnline"),
  viewGedcom: explainerPage("viewGedcom"),
  kinshipTerms: explainerPage("kinshipTerms"),
  ahnentafel: explainerPage("ahnentafel"),
  startResearch: guidePage("startResearch"),
  ahnenblattMac: guidePage("ahnenblattMac"),
  macFamilyTreeWindows: guidePage("macFamilyTreeWindows"),
  glossary: glossaryPage,
  kurrent: termPage("kurrent"),
  kalender: termPage("kalender"),
  kirchenbuch: termPage("kirchenbuch"),
  personenstandsregister: termPage("personenstandsregister"),
  ahnenpass: termPage("ahnenpass"),
  familienstammbuch: termPage("familienstammbuch"),
  ortsfamilienbuch: termPage("ortsfamilienbuch"),
  passagierliste: termPage("passagierliste"),
  volkszaehlung: termPage("volkszaehlung"),
  dnaTest: termPage("dnaTest"),
  stammbaum: termPage("stammbaum"),
  toterPunkt: termPage("toterPunkt"),
  news: newsPage(news),
  press: pressPage,
  imprint: imprintPage,
  privacy: privacyPage,
});

/** A file of the finished site: path below the output folder and content. */
export interface SiteFile {
  content: string;
  path: string;
}

/** The pages of the versions, below "Neu in Urahn". */
const versionAddresses = (
  news: News
): { address: Address; version: string }[] =>
  newsEntries(news)
    .filter(hasPage)
    .map((entry) => ({
      address: versionAddress(entry.version),
      version: entry.version,
    }));

/** Every address with its other languages, so they are found together. */
const sitemap = (news: News): string => {
  const addresses = [
    ...PAGE_IDS.map((page) => ADDRESSES[page]),
    ...versionAddresses(news).map(({ address }) => address),
  ];
  const urls = addresses.flatMap((address) => {
    const languages = alternates(address);
    const links = languages
      .map(
        ({ href, hreflang }) =>
          `<xhtml:link rel="alternate" hreflang="${hreflang}" href="${href}"/>`
      )
      .join("");
    return languages
      .filter(({ hreflang }) => hreflang !== "x-default")
      .map(({ href }) => `<url><loc>${href}</loc>${links}</url>`);
  });
  return `<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9" xmlns:xhtml="http://www.w3.org/1999/xhtml">${urls.join("")}</urlset>\n`;
};

const TITLE_SUFFIX = / – Urahn$/u;

/**
 * The site for language models (llmstxt.org): what Urahn is, then every
 * page with its title and description, one list per language.
 */
const llmsTxt = (byPage: ReturnType<typeof pages>, news: News): string => {
  const home = byPage.home(TEXTS.en, "en");
  const lists = SITE_LOCALES.map((locale) => {
    const text = TEXTS[locale];
    const lines = PAGE_IDS.map((page) => {
      const { description, title } = byPage[page](text, locale);
      const name = title.replace(TITLE_SUFFIX, "");
      return `- [${name}](${SITE_ORIGIN}${ADDRESSES[page][locale]}): ${description}`;
    });
    const versions = versionAddresses(news).map(({ address, version }) => {
      const { description, title } = versionPage(news, version)(text, locale);
      return `- [${title}](${SITE_ORIGIN}${address[locale]}): ${description}`;
    });
    return `## ${LANGUAGE_NAMES[locale]}\n\n${[...lines, ...versions].join("\n")}`;
  });
  return `# Urahn\n\n> ${home.description}\n\n${lists.join("\n\n")}\n`;
};

/**
 * The reference of the GEDCOM extension tags: one page for all of them and
 * one per tag, at the address a GEDCOM 7 file declares the tag with. They
 * are a reference in one language and stay out of the sitemap.
 */
const gedcomPages = (assets: Assets): SiteFile[] => {
  const text = TEXTS[GEDCOM_LOCALE];
  const page = (path: string, content: PageContent): SiteFile => ({
    content: layout({ ...content, assets, locale: GEDCOM_LOCALE, text }),
    path: `${path.slice(1)}index.html`,
  });
  return [
    page(GEDCOM_EXTENSIONS_PATH, extensionIndexPage()),
    ...GEDCOM_EXTENSIONS.map((extension) =>
      page(extensionPath(extension.tag), extensionPage(extension))
    ),
  ];
};

/**
 * Every page in every language, the reference of the GEDCOM tags, the page
 * for a missing address, the sitemap and `llms.txt`. `news` is what changed in Urahn
 * (`scripts/changes.ts`).
 */
export const buildSite = (assets: Assets, news: News = NO_NEWS): SiteFile[] => {
  const byPage = pages(news);
  const files = SITE_LOCALES.flatMap((locale) =>
    PAGE_IDS.map((page): SiteFile => {
      const address = ADDRESSES[page];
      const text = TEXTS[locale];
      return {
        content: layout({
          ...byPage[page](text, locale),
          address,
          assets,
          locale,
          text,
        }),
        path: `${address[locale].slice(1)}index.html`,
      };
    })
  );
  const versionFiles = SITE_LOCALES.flatMap((locale) =>
    versionAddresses(news).map(({ address, version }): SiteFile => {
      const text = TEXTS[locale];
      return {
        content: layout({
          ...versionPage(news, version)(text, locale),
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
    ...files,
    ...gedcomPages(assets),
    {
      content: layout({
        ...notFoundPage(text, NOT_FOUND_LOCALE),
        assets,
        locale: NOT_FOUND_LOCALE,
        text,
      }),
      path: "404.html",
    },
    ...versionFiles,
    ...SITE_LOCALES.map((locale) => ({
      content: newsFeed(news, TEXTS[locale], locale),
      path: feedPath(locale).slice(1),
    })),
    { content: sitemap(news), path: "sitemap.xml" },
    { content: llmsTxt(byPage, news), path: "llms.txt" },
  ];
};
