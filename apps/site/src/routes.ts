import { SITE_LOCALES } from "./content/types";
import type { SiteLocale } from "./content/types";
import { SITE_ORIGIN } from "./links";

/** Where one page lives in each language. */
export type Address = Readonly<Record<SiteLocale, string>>;

/** The pages of the site. A new page starts with its name here. */
export const PAGE_IDS = [
  "home",
  "faq",
  "guides",
  "openGedcom",
  "ancestry",
  "myHeritage",
  "compare",
  "press",
  "imprint",
  "privacy",
] as const;
export type PageId = (typeof PAGE_IDS)[number];

export const ADDRESSES: Readonly<Record<PageId, Address>> = {
  home: { de: "/", en: "/en/" },
  faq: { de: "/fragen/", en: "/en/faq/" },
  guides: { de: "/anleitungen/", en: "/en/guides/" },
  openGedcom: {
    de: "/anleitungen/gedcom-datei-oeffnen/",
    en: "/en/guides/open-gedcom-file/",
  },
  ancestry: {
    de: "/anleitungen/stammbaum-aus-ancestry-exportieren/",
    en: "/en/guides/export-family-tree-from-ancestry/",
  },
  myHeritage: {
    de: "/anleitungen/stammbaum-aus-myheritage-exportieren/",
    en: "/en/guides/export-family-tree-from-myheritage/",
  },
  compare: {
    de: "/stammbaum-programme-ohne-cloud/",
    en: "/en/family-tree-software-without-cloud/",
  },
  press: { de: "/presse/", en: "/en/press/" },
  imprint: { de: "/impressum/", en: "/en/imprint/" },
  privacy: { de: "/datenschutz/", en: "/en/privacy/" },
};

export const pagePath = (locale: SiteLocale, page: PageId): string =>
  ADDRESSES[page][locale];

/** Places on the home page that other pages link to. */
export const ANCHORS = {
  download: "download",
  features: "funktionen",
} as const;

/** The language offered to visitors whose own is neither of ours. */
const FALLBACK_LOCALE: SiteLocale = "en";

export interface Alternate {
  href: string;
  hreflang: string;
}

/** Every language of a page, for the head of the page and for the sitemap. */
export const alternates = (address: Address): Alternate[] => [
  ...SITE_LOCALES.map((locale) => ({
    href: `${SITE_ORIGIN}${address[locale]}`,
    hreflang: locale,
  })),
  { href: `${SITE_ORIGIN}${address[FALLBACK_LOCALE]}`, hreflang: "x-default" },
];

export const otherLocale = (locale: SiteLocale): SiteLocale =>
  locale === "de" ? "en" : "de";

/** The picture a shared link shows, 1200 x 630, one per language. */
export const socialImagePath = (locale: SiteLocale): string =>
  `/og-${locale}.png`;
