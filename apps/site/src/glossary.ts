import { GLOSSARY_IDS } from "./content/types";
import type { ArticleId, GlossaryFigureId, GlossaryId } from "./content/types";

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
  ahnenpass: { page: "startResearch", see: ["personenstandsregister"] },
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
  dnaTest: { see: ["centimorgan", "mannesstamm"] },
  faecher: { see: ["ahnentafel", "stammbaum"] },
  familienstammbuch: { see: ["personenstandsregister"] },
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
  kalender: { see: ["unsicheresDatum"] },
  kekule: { page: "ahnentafel", see: ["ahnentafel", "proband"] },
  kirchenbuch: {
    page: "startResearch",
    see: ["taufe", "latein", "personenstandsregister"],
  },
  kurrent: { see: ["suetterlin", "transkription"] },
  latein: { see: ["kirchenbuch"] },
  mannesstamm: { see: ["stammtafel", "dnaTest"] },
  nachfahrentafel: { see: ["stammtafel", "ahnentafel"] },
  nachkommen: { see: ["vorfahren", "nachfahrentafel"] },
  namensvariante: { see: ["geburtsname", "patronym"] },
  ortsfamilienbuch: { see: ["kirchenbuch"] },
  passagierliste: { see: ["volkszaehlung"] },
  pate: { see: ["taufe", "fanClub"] },
  patronym: { see: ["namensvariante"] },
  personenstandsregister: {
    page: "startResearch",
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
  stammbaum: { see: ["ahnentafel", "nachfahrentafel"] },
  stammtafel: { see: ["mannesstamm", "nachfahrentafel"] },
  stiefeltern: { see: ["halbgeschwister", "schwaegerschaft"] },
  suetterlin: { see: ["kurrent"] },
  taufe: { see: ["pate", "kirchenbuch"] },
  toterPunkt: { see: ["fanClub", "dnaTest"] },
  transkription: { see: ["kurrent", "quelle"] },
  trauzeuge: { see: ["aufgebot", "fanClub"] },
  unehelich: { see: ["kirchenbuch", "latein"] },
  unsicheresDatum: { see: ["kalender"] },
  urahn: { see: ["vorfahren"] },
  verwandtschaftsgrad: {
    page: "kinshipTerms",
    see: ["seitenlinie", "schwaegerschaft"],
  },
  volkszaehlung: { see: ["passagierliste"] },
  vorfahren: { see: ["nachkommen", "ahnentafel"] },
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
  ancestry: ["gedcom", "dnaTest"],
  compareLocal: ["gedcom"],
  compareOnline: ["gedcom", "dnaTest"],
  macFamilyTreeWindows: ["gedcom"],
  myHeritage: ["gedcom", "dnaTest"],
  viewGedcom: ["gedcom", "gedzip"],
};

/** The terms of the lexicon an article links to at its end. */
export const articleTerms = (id: ArticleId): GlossaryId[] => {
  const explained = GLOSSARY_IDS.filter(
    (term) => GLOSSARY_LINKS[term]?.page === id
  );
  return [...new Set([...explained, ...(ARTICLE_TERMS[id] ?? [])])];
};
