import { SITE_ORIGIN } from "./links";
import { SITE_LOCALES } from "./site-locales";
import type { SiteLocale } from "./site-locales";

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
  home: {
    de: "/",
    en: "/en/",
    es: "/es/",
    fr: "/fr/",
    pt: "/pt/",
  },
  faq: {
    de: "/fragen/",
    en: "/en/faq/",
    es: "/es/preguntas/",
    fr: "/fr/questions/",
    pt: "/pt/perguntas/",
  },
  guides: {
    de: "/ratgeber/",
    en: "/en/guides/",
    es: "/es/guias/",
    fr: "/fr/guides/",
    pt: "/pt/guias/",
  },
  openGedcom: {
    de: "/ratgeber/gedcom-datei-oeffnen/",
    en: "/en/guides/open-gedcom-file/",
    es: "/es/guias/abrir-archivo-gedcom/",
    fr: "/fr/guides/ouvrir-fichier-gedcom/",
    pt: "/pt/guias/abrir-arquivo-gedcom/",
  },
  ancestry: {
    de: "/ratgeber/stammbaum-aus-ancestry-exportieren/",
    en: "/en/guides/export-family-tree-from-ancestry/",
    es: "/es/guias/exportar-arbol-genealogico-de-ancestry/",
    fr: "/fr/guides/exporter-arbre-genealogique-ancestry/",
    pt: "/pt/guias/exportar-arvore-genealogica-do-ancestry/",
  },
  myHeritage: {
    de: "/ratgeber/stammbaum-aus-myheritage-exportieren/",
    en: "/en/guides/export-family-tree-from-myheritage/",
    es: "/es/guias/exportar-arbol-genealogico-de-myheritage/",
    fr: "/fr/guides/exporter-arbre-genealogique-myheritage/",
    pt: "/pt/guias/exportar-arvore-genealogica-do-myheritage/",
  },
  compareLocal: {
    de: "/ratgeber/stammbaum-programme-ohne-cloud/",
    en: "/en/guides/family-tree-software-without-cloud/",
    es: "/es/guias/programas-arbol-genealogico-sin-nube/",
    fr: "/fr/guides/logiciels-genealogie-sans-cloud/",
    pt: "/pt/guias/programas-arvore-genealogica-sem-nuvem/",
  },
  compareOnline: {
    de: "/ratgeber/online-stammbaum-vergleich/",
    en: "/en/guides/online-family-tree-sites-compared/",
    es: "/es/guias/comparativa-arboles-genealogicos-online/",
    fr: "/fr/guides/comparatif-sites-genealogie-en-ligne/",
    pt: "/pt/guias/comparativo-sites-arvore-genealogica-online/",
  },
  viewGedcom: {
    de: "/ratgeber/gedcom-viewer-online/",
    en: "/en/guides/gedcom-viewer-online/",
    es: "/es/guias/visor-gedcom-online/",
    fr: "/fr/guides/visionneuse-gedcom-en-ligne/",
    pt: "/pt/guias/visualizador-gedcom-online/",
  },
  kinshipTerms: {
    de: "/ratgeber/verwandtschaftsgrade/",
    en: "/en/guides/cousin-relationships/",
    es: "/es/guias/grados-de-parentesco/",
    fr: "/fr/guides/degres-de-parente/",
    pt: "/pt/guias/graus-de-parentesco/",
  },
  ahnentafel: {
    de: "/ratgeber/ahnentafel/",
    en: "/en/guides/ahnentafel-numbering/",
    es: "/es/guias/numeracion-ahnentafel/",
    fr: "/fr/guides/numerotation-sosa-stradonitz/",
    pt: "/pt/guias/numeracao-ahnentafel/",
  },
  startResearch: {
    de: "/ratgeber/ahnenforschung-anfangen/",
    en: "/en/guides/research-german-ancestors/",
    es: "/es/guias/investigar-antepasados-alemanes/",
    fr: "/fr/guides/rechercher-ancetres-allemands/",
    pt: "/pt/guias/pesquisar-antepassados-alemaes/",
  },
  ahnenblattMac: {
    de: "/ratgeber/ahnenblatt-fuer-mac/",
    en: "/en/guides/ahnenblatt-for-mac/",
    es: "/es/guias/ahnenblatt-para-mac/",
    fr: "/fr/guides/ahnenblatt-pour-mac/",
    pt: "/pt/guias/ahnenblatt-para-mac/",
  },
  macFamilyTreeWindows: {
    de: "/ratgeber/macfamilytree-fuer-windows/",
    en: "/en/guides/macfamilytree-for-windows/",
    es: "/es/guias/macfamilytree-para-windows/",
    fr: "/fr/guides/macfamilytree-pour-windows/",
    pt: "/pt/guias/macfamilytree-para-windows/",
  },
  glossary: {
    de: "/lexikon/",
    en: "/en/glossary/",
    es: "/es/glosario/",
    fr: "/fr/glossaire/",
    pt: "/pt/glossario/",
  },
  kurrent: {
    de: "/lexikon/kurrentschrift-lesen/",
    en: "/en/glossary/read-old-german-handwriting/",
    es: "/es/glosario/leer-escritura-kurrent/",
    fr: "/fr/glossaire/lire-ecriture-kurrent/",
    pt: "/pt/glossario/ler-escrita-kurrent/",
  },
  kalender: {
    de: "/lexikon/julianischer-kalender/",
    en: "/en/glossary/julian-gregorian-calendar/",
    es: "/es/glosario/calendario-juliano-gregoriano/",
    fr: "/fr/glossaire/calendrier-julien-gregorien/",
    pt: "/pt/glossario/calendario-juliano-gregoriano/",
  },
  kirchenbuch: {
    de: "/lexikon/kirchenbuecher-online/",
    en: "/en/glossary/german-church-records-online/",
    es: "/es/glosario/registros-parroquiales-alemanes-online/",
    fr: "/fr/glossaire/registres-paroissiaux-allemands-en-ligne/",
    pt: "/pt/glossario/registros-paroquiais-alemaes-online/",
  },
  personenstandsregister: {
    de: "/lexikon/personenstandsregister/",
    en: "/en/glossary/german-civil-registration/",
    es: "/es/glosario/registro-civil-aleman/",
    fr: "/fr/glossaire/etat-civil-allemand/",
    pt: "/pt/glossario/registro-civil-alemao/",
  },
  ahnenpass: {
    de: "/lexikon/ahnenpass/",
    en: "/en/glossary/ahnenpass/",
    es: "/es/glosario/ahnenpass/",
    fr: "/fr/glossaire/ahnenpass/",
    pt: "/pt/glossario/ahnenpass/",
  },
  familienstammbuch: {
    de: "/lexikon/familienstammbuch/",
    en: "/en/glossary/familienstammbuch/",
    es: "/es/glosario/familienstammbuch/",
    fr: "/fr/glossaire/familienstammbuch/",
    pt: "/pt/glossario/familienstammbuch/",
  },
  ortsfamilienbuch: {
    de: "/lexikon/ortsfamilienbuch/",
    en: "/en/glossary/ortsfamilienbuch/",
    es: "/es/glosario/ortsfamilienbuch/",
    fr: "/fr/glossaire/ortsfamilienbuch/",
    pt: "/pt/glossario/ortsfamilienbuch/",
  },
  passagierliste: {
    de: "/lexikon/passagierlisten/",
    en: "/en/glossary/german-emigrant-passenger-lists/",
    es: "/es/glosario/listas-de-pasajeros-emigrantes-alemanes/",
    fr: "/fr/glossaire/listes-passagers-emigrants-allemands/",
    pt: "/pt/glossario/listas-de-passageiros-emigrantes-alemaes/",
  },
  volkszaehlung: {
    de: "/lexikon/volkszaehlung-1939/",
    en: "/en/glossary/german-census-1939/",
    es: "/es/glosario/censo-aleman-1939/",
    fr: "/fr/glossaire/recensement-allemand-1939/",
    pt: "/pt/glossario/censo-alemao-1939/",
  },
  dnaTest: {
    de: "/lexikon/dna-test-ahnenforschung/",
    en: "/en/glossary/dna-test-genealogy/",
    es: "/es/glosario/test-adn-genealogia/",
    fr: "/fr/glossaire/test-adn-genealogie/",
    pt: "/pt/glossario/teste-dna-genealogia/",
  },
  stammbaum: {
    de: "/lexikon/stammbaum-ahnentafel-stammtafel/",
    en: "/en/glossary/family-tree-pedigree-chart/",
    es: "/es/glosario/arbol-genealogico-tabla-de-ascendientes/",
    fr: "/fr/glossaire/arbre-genealogique-tableau-ascendance/",
    pt: "/pt/glossario/arvore-genealogica-quadro-de-costados/",
  },
  toterPunkt: {
    de: "/lexikon/toter-punkt/",
    en: "/en/glossary/brick-wall-genealogy/",
    es: "/es/glosario/callejon-sin-salida-genealogia/",
    fr: "/fr/glossaire/impasse-genealogique/",
    pt: "/pt/glossario/beco-sem-saida-genealogia/",
  },
  news: {
    de: "/neu/",
    en: "/en/whats-new/",
    es: "/es/novedades/",
    fr: "/fr/nouveautes/",
    pt: "/pt/novidades/",
  },
  press: {
    de: "/presse/",
    en: "/en/press/",
    es: "/es/prensa/",
    fr: "/fr/presse/",
    pt: "/pt/imprensa/",
  },
  imprint: {
    de: "/impressum/",
    en: "/en/imprint/",
    es: "/es/aviso-legal/",
    fr: "/fr/mentions-legales/",
    pt: "/pt/aviso-legal/",
  },
  privacy: {
    de: "/datenschutz/",
    en: "/en/privacy/",
    es: "/es/privacidad/",
    fr: "/fr/confidentialite/",
    pt: "/pt/privacidade/",
  },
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

/**
 * The language tag of each language, for `lang` and `hreflang`. The
 * Portuguese pages are written in Brazilian Portuguese, as in the app.
 */
export const LANGUAGE_TAGS: Readonly<Record<SiteLocale, string>> = {
  de: "de",
  en: "en",
  es: "es",
  fr: "fr",
  pt: "pt-BR",
};

/** How each language writes dates and numbers: English as in Britain. */
export const FORMAT_LOCALES: Readonly<Record<SiteLocale, string>> = {
  de: "de-DE",
  en: "en-GB",
  es: "es",
  fr: "fr-FR",
  pt: "pt-BR",
};

/** Each language in its own words, for the language menu. */
export const LANGUAGE_NAMES: Readonly<Record<SiteLocale, string>> = {
  de: "Deutsch",
  en: "English",
  es: "Español",
  fr: "Français",
  pt: "Português",
};

/** Every language of a page, for the head of the page and for the sitemap. */
export const alternates = (address: Address): Alternate[] => [
  ...SITE_LOCALES.map((locale) => ({
    href: `${SITE_ORIGIN}${address[locale]}`,
    hreflang: LANGUAGE_TAGS[locale],
  })),
  { href: `${SITE_ORIGIN}${address[FALLBACK_LOCALE]}`, hreflang: "x-default" },
];

/** The picture a shared link shows, 1200 x 630, one per language. */
export const socialImagePath = (locale: SiteLocale): string =>
  `/og-${locale}.jpg`;
