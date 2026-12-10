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
  "compareLocal",
  "compareOnline",
  "viewGedcom",
  "kinshipTerms",
  "ahnentafel",
  "startResearch",
  "ahnenblattMac",
  "macFamilyTreeWindows",
  "glossary",
  "kurrent",
  "kalender",
  "kirchenbuch",
  "personenstandsregister",
  "ahnenpass",
  "familienstammbuch",
  "ortsfamilienbuch",
  "passagierliste",
  "volkszaehlung",
  "dnaTest",
  "stammbaum",
  "toterPunkt",
  "news",
  "press",
  "imprint",
  "privacy",
] as const;
export type PageId = (typeof PAGE_IDS)[number];

export const ADDRESSES: Readonly<Record<PageId, Address>> = {
  home: { de: "/", en: "/en/" },
  faq: { de: "/fragen/", en: "/en/faq/" },
  guides: { de: "/ratgeber/", en: "/en/guides/" },
  openGedcom: {
    de: "/ratgeber/gedcom-datei-oeffnen/",
    en: "/en/guides/open-gedcom-file/",
  },
  ancestry: {
    de: "/ratgeber/stammbaum-aus-ancestry-exportieren/",
    en: "/en/guides/export-family-tree-from-ancestry/",
  },
  myHeritage: {
    de: "/ratgeber/stammbaum-aus-myheritage-exportieren/",
    en: "/en/guides/export-family-tree-from-myheritage/",
  },
  compareLocal: {
    de: "/ratgeber/stammbaum-programme-ohne-cloud/",
    en: "/en/guides/family-tree-software-without-cloud/",
  },
  compareOnline: {
    de: "/ratgeber/online-stammbaum-vergleich/",
    en: "/en/guides/online-family-tree-sites-compared/",
  },
  viewGedcom: {
    de: "/ratgeber/gedcom-viewer-online/",
    en: "/en/guides/gedcom-viewer-online/",
  },
  kinshipTerms: {
    de: "/ratgeber/verwandtschaftsgrade/",
    en: "/en/guides/cousin-relationships/",
  },
  ahnentafel: {
    de: "/ratgeber/ahnentafel/",
    en: "/en/guides/ahnentafel-numbering/",
  },
  startResearch: {
    de: "/ratgeber/ahnenforschung-anfangen/",
    en: "/en/guides/research-german-ancestors/",
  },
  ahnenblattMac: {
    de: "/ratgeber/ahnenblatt-fuer-mac/",
    en: "/en/guides/ahnenblatt-for-mac/",
  },
  macFamilyTreeWindows: {
    de: "/ratgeber/macfamilytree-fuer-windows/",
    en: "/en/guides/macfamilytree-for-windows/",
  },
  glossary: { de: "/lexikon/", en: "/en/glossary/" },
  kurrent: {
    de: "/lexikon/kurrentschrift-lesen/",
    en: "/en/glossary/read-old-german-handwriting/",
  },
  kalender: {
    de: "/lexikon/julianischer-kalender/",
    en: "/en/glossary/julian-gregorian-calendar/",
  },
  kirchenbuch: {
    de: "/lexikon/kirchenbuecher-online/",
    en: "/en/glossary/german-church-records-online/",
  },
  personenstandsregister: {
    de: "/lexikon/personenstandsregister/",
    en: "/en/glossary/german-civil-registration/",
  },
  ahnenpass: { de: "/lexikon/ahnenpass/", en: "/en/glossary/ahnenpass/" },
  familienstammbuch: {
    de: "/lexikon/familienstammbuch/",
    en: "/en/glossary/familienstammbuch/",
  },
  ortsfamilienbuch: {
    de: "/lexikon/ortsfamilienbuch/",
    en: "/en/glossary/ortsfamilienbuch/",
  },
  passagierliste: {
    de: "/lexikon/passagierlisten/",
    en: "/en/glossary/german-emigrant-passenger-lists/",
  },
  volkszaehlung: {
    de: "/lexikon/volkszaehlung-1939/",
    en: "/en/glossary/german-census-1939/",
  },
  dnaTest: {
    de: "/lexikon/dna-test-ahnenforschung/",
    en: "/en/glossary/dna-test-genealogy/",
  },
  stammbaum: {
    de: "/lexikon/stammbaum-ahnentafel-stammtafel/",
    en: "/en/glossary/family-tree-pedigree-chart/",
  },
  toterPunkt: {
    de: "/lexikon/toter-punkt/",
    en: "/en/glossary/brick-wall-genealogy/",
  },
  news: { de: "/neu/", en: "/en/whats-new/" },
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
