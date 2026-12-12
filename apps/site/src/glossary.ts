import { GLOSSARY_IDS, TERM_PAGE_IDS } from "./content/types";
import type {
  ArticleId,
  GlossaryFigureId,
  GlossaryId,
  TermPageId,
} from "./content/types";

/** What a term of the lexicon leads on to, the same in every language. */
export interface GlossaryLinks {
  /** A page of the site that explains the term at length. */
  page?: ArticleId;
  /** Related terms of the lexicon. */
  see?: readonly GlossaryId[];
}

export const GLOSSARY_LINKS: Readonly<
  Partial<Record<GlossaryId, GlossaryLinks>>
> = {
  adoption: { see: ["stiefeltern"] },
  ahnenforschung: { page: "startResearch", see: ["stammbaum", "quelle"] },
  ahnenliste: { page: "ahnentafel", see: ["ahnentafel", "kekule"] },
  ahnenpass: { page: "ahnenpass", see: ["personenstandsregister"] },
  ahnenschwund: { page: "ahnentafel", see: ["kekule", "vorfahren"] },
  ahnentafel: {
    page: "ahnentafel",
    see: ["kekule", "nachfahrentafel", "stammbaum"],
  },
  aufgebot: { see: ["trauzeuge", "kirchenbuch"] },
  beleg: { see: ["quelle", "primaerquelle"] },
  centimorgan: { see: ["dnaTest"] },
  cousin2: {
    page: "kinshipTerms",
    see: ["cousinOnceRemoved", "verwandtschaftsgrad"],
  },
  cousinOnceRemoved: { page: "kinshipTerms", see: ["cousin2"] },
  dnaTest: { page: "dnaTest", see: ["centimorgan", "mannesstamm"] },
  faecher: { see: ["ahnentafel", "stammbaum"] },
  familienstammbuch: {
    page: "familienstammbuch",
    see: ["personenstandsregister"],
  },
  fanClub: { see: ["toterPunkt", "pate", "trauzeuge"] },
  gedcom: { page: "openGedcom", see: ["gedzip"] },
  gedzip: { page: "openGedcom", see: ["gedcom"] },
  geburtsname: { see: ["namensvariante"] },
  genanntName: { see: ["namensvariante"] },
  grossonkel: {
    page: "kinshipTerms",
    see: ["seitenlinie", "verwandtschaftsgrad"],
  },
  halbgeschwister: { see: ["stiefeltern"] },
  kalender: { page: "kalender", see: ["unsicheresDatum"] },
  kekule: { page: "ahnentafel", see: ["ahnentafel", "proband"] },
  kirchenbuch: {
    page: "kirchenbuch",
    see: ["taufe", "latein", "personenstandsregister"],
  },
  kurrent: { page: "kurrent", see: ["suetterlin", "transkription"] },
  latein: { see: ["kirchenbuch"] },
  mannesstamm: { see: ["mutterlinie", "stammtafel", "dnaTest"] },
  mutterlinie: { see: ["mannesstamm", "geburtsname", "dnaTest"] },
  nachfahrentafel: { see: ["stammtafel", "ahnentafel"] },
  nachkommen: { see: ["vorfahren", "nachfahrentafel"] },
  namensvariante: { see: ["geburtsname", "patronym"] },
  ortsfamilienbuch: { page: "ortsfamilienbuch", see: ["kirchenbuch"] },
  passagierliste: { page: "passagierliste", see: ["volkszaehlung"] },
  pate: { see: ["taufe", "fanClub"] },
  patronym: { see: ["namensvariante"] },
  personenstandsregister: {
    page: "personenstandsregister",
    see: ["kirchenbuch", "familienstammbuch"],
  },
  primaerquelle: { see: ["quelle", "beleg"] },
  proband: { see: ["ahnentafel", "kekule"] },
  quelle: { see: ["beleg", "primaerquelle"] },
  rufname: { see: ["namensvariante"] },
  schwaegerschaft: {
    page: "kinshipTerms",
    see: ["verwandtschaftsgrad", "stiefeltern"],
  },
  seitenlinie: {
    page: "kinshipTerms",
    see: ["verwandtschaftsgrad", "mannesstamm"],
  },
  stammbaum: { page: "stammbaum", see: ["ahnentafel", "nachfahrentafel"] },
  stammtafel: { see: ["mannesstamm", "mutterlinie", "nachfahrentafel"] },
  stiefeltern: { see: ["halbgeschwister", "schwaegerschaft"] },
  suetterlin: { see: ["kurrent"] },
  taufe: { see: ["pate", "kirchenbuch"] },
  toterPunkt: { page: "toterPunkt", see: ["fanClub", "dnaTest"] },
  transkription: { see: ["kurrent", "quelle"] },
  trauzeuge: { see: ["aufgebot", "fanClub"] },
  unehelich: { see: ["kirchenbuch", "latein"] },
  unsicheresDatum: { see: ["kalender"] },
  urahn: { see: ["vorfahren"] },
  verwandtschaftsgrad: {
    page: "kinshipTerms",
    see: ["seitenlinie", "schwaegerschaft"],
  },
  volkszaehlung: { page: "volkszaehlung", see: ["passagierliste"] },
  vorfahren: { see: ["nachkommen", "ahnentafel"] },
};

const WIKI_DE = "https://de.wikipedia.org/wiki/";
const WIKI_EN = "https://en.wikipedia.org/wiki/";

/**
 * Articles of Wikipedia about the same thing as a term, so that search
 * engines and language models know which thing the term means. Each address
 * was opened and checked in December 2026.
 */
export const GLOSSARY_SAME_AS: Readonly<
  Partial<Record<GlossaryId, readonly string[]>>
> = {
  ahnenpass: [`${WIKI_DE}Ahnenpass`, `${WIKI_EN}Ahnenpass`],
  dnaTest: [`${WIKI_DE}Genetische_Genealogie`, `${WIKI_EN}Genetic_genealogy`],
  familienstammbuch: [`${WIKI_DE}Familienstammbuch`],
  kalender: [
    `${WIKI_DE}Gregorianischer_Kalender`,
    `${WIKI_EN}Gregorian_calendar`,
  ],
  kirchenbuch: [`${WIKI_DE}Kirchenbuch`, `${WIKI_EN}Parish_register`],
  kurrent: [`${WIKI_DE}Deutsche_Kurrentschrift`, `${WIKI_EN}Kurrent`],
  ortsfamilienbuch: [
    `${WIKI_DE}Ortsfamilienbuch`,
    `${WIKI_EN}Parish_family_book`,
  ],
  passagierliste: [`${WIKI_EN}Passenger_list`],
  proofStandard: [`${WIKI_EN}Genealogical_Proof_Standard`],
  personenstandsregister: [
    `${WIKI_DE}Personenstandsregister`,
    `${WIKI_EN}Civil_registration`,
  ],
  stammbaum: [`${WIKI_DE}Stammbaum`, `${WIKI_EN}Family_tree`],
  volkszaehlung: [`${WIKI_DE}Volksz%C3%A4hlung`, `${WIKI_EN}Census`],
};

/** The term each drawing belongs to. The cards at the top follow this order. */
export const GLOSSARY_FIGURES: Readonly<Record<GlossaryFigureId, GlossaryId>> =
  {
    ahnenschwund: "ahnenschwund",
    centimorgan: "centimorgan",
    cousin2: "cousin2",
    faecher: "faecher",
    forms: "stammbaum",
    kekule: "kekule",
  };

const UMLAUTS: Readonly<Record<string, string>> = {
  ä: "ae",
  ö: "oe",
  ß: "ss",
  ü: "ue",
};
const UMLAUT = /[äöüß]/gu;
const MARKS = /\p{M}/gu;
const NOT_A_WORD = /[^a-z0-9]+/gu;
const EDGES = /^-|-$/gu;

/** The anchor of a term on the page: its name in plain letters, `cousin-2-grades`. */
export const termAnchor = (term: string): string =>
  term
    .toLowerCase()
    .replaceAll(UMLAUT, (letter) => UMLAUTS[letter] ?? letter)
    .normalize("NFD")
    .replaceAll(MARKS, "")
    .replaceAll(NOT_A_WORD, "-")
    .replaceAll(EDGES, "");

/** The letter a term is listed under: `Ä` and `É` go with `A` and `E`. */
export const termLetter = (term: string): string =>
  term.normalize("NFD").replaceAll(MARKS, "").charAt(0).toUpperCase();

/**
 * Terms an article uses without explaining them at length; they are linked
 * at its end beside the terms the article explains itself (`page`).
 */
const ARTICLE_TERMS: Readonly<
  Partial<Record<ArticleId, readonly GlossaryId[]>>
> = {
  ahnenblattMac: ["gedcom"],
  startResearch: ["ahnenpass", "kirchenbuch", "personenstandsregister"],
  ancestry: ["gedcom", "dnaTest"],
  compareLocal: ["gedcom"],
  compareOnline: ["gedcom", "dnaTest"],
  macFamilyTreeWindows: ["gedcom"],
  myHeritage: ["gedcom", "dnaTest"],
  viewGedcom: ["gedcom", "gedzip"],
};

export const isTermPage = (id: string): id is TermPageId =>
  (TERM_PAGE_IDS as readonly string[]).includes(id);

/**
 * The terms of the lexicon an article links to at its end. The page of a
 * term links to the terms its entry names as related.
 */
export const articleTerms = (id: ArticleId): GlossaryId[] => {
  if (isTermPage(id)) {
    return [...(GLOSSARY_LINKS[id]?.see ?? [])];
  }
  const explained = GLOSSARY_IDS.filter(
    (term) => GLOSSARY_LINKS[term]?.page === id
  );
  return [...new Set([...explained, ...(ARTICLE_TERMS[id] ?? [])])];
};

/** The `sameAs` of a term in structured data, where it has one. */
export const sameAs = (id: GlossaryId): { sameAs?: readonly string[] } => {
  const links = GLOSSARY_SAME_AS[id];
  return links ? { sameAs: links } : {};
};
