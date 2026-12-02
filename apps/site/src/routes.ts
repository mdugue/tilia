import type { SiteLocale } from "./content/types";

/** The pages of the site and where each one lives per language. */
export const PAGES = ["home", "imprint", "privacy"] as const;
export type PageId = (typeof PAGES)[number];

const PATHS: Readonly<Record<SiteLocale, Readonly<Record<PageId, string>>>> = {
  de: { home: "/", imprint: "/impressum/", privacy: "/datenschutz/" },
  en: { home: "/en/", imprint: "/en/imprint/", privacy: "/en/privacy/" },
};

export const pagePath = (locale: SiteLocale, page: PageId): string =>
  PATHS[locale][page];

export const otherLocale = (locale: SiteLocale): SiteLocale =>
  locale === "de" ? "en" : "de";

/** The picture a shared link shows, 1200 x 630, one per language. */
export const socialImagePath = (locale: SiteLocale): string =>
  `/og-${locale}.png`;
