import { pickGendered } from "./lang";
import type { Form, Gender, Lang, Stem, TermExtra } from "./lang";

/*
 * Portuguese kinship terms (Brazilian usage).
 *
 * Direct line with the Greek counters genealogists use: pai, avô, bisavô,
 * trisavô, tetravô, pentavô … decavô, then a number ("11.º avô"; the avô
 * is the first). Descendants mirror it: filho, neto, bisneto, trineto,
 * tetraneto … decaneto.
 *
 * Collateral relatives, with up = generations from A to the common
 * ancestor and down = generations from there to B:
 *
 *   up = down       irmão (1) or primo; from the second degree on "primo
 *                   de 2.º grau" (3,3)
 *   up > down       tio, tio-avô, tio-bisavô; `down` > 1 is the degree:
 *                   (3,2) parent's first cousin = "tio de 2.º grau"
 *   up < down       sobrinho, sobrinho-neto, …; `up` > 1 is the degree
 *
 * Portuguese has no neutral nouns for relatives, so an unknown sex reads
 * "pai/mãe".
 */

type Pair = readonly [male: string, female: string];

const GRANDPARENT: Pair = ["avô", "avó"];
const GRANDCHILD: Pair = ["neto", "neta"];

/** Index = generations; the first two have words of their own. */
const ANCESTOR_PREFIXES = [
  "",
  "",
  "",
  "bis",
  "tris",
  "tetr",
  "pent",
  "hex",
  "hept",
  "oct",
  "ene",
  "dec",
];

const DESCENDANT_PREFIXES = [
  "",
  "",
  "",
  "bis",
  "tri",
  "tetra",
  "penta",
  "hexa",
  "hepta",
  "octa",
  "enea",
  "deca",
];

const PARENT: Pair = ["pai", "mãe"];
const CHILD: Pair = ["filho", "filha"];
const SIBLING: Pair = ["irmão", "irmã"];
const COUSIN: Pair = ["primo", "prima"];
const UNCLE: Pair = ["tio", "tia"];
const NEPHEW: Pair = ["sobrinho", "sobrinha"];

const STEP: Record<string, Pair> = {
  "0,1": ["enteado", "enteada"],
  "1,0": ["padrasto", "madrasta"],
};

const IN_LAW: Record<string, Pair> = {
  "0,1": ["genro", "nora"],
  "1,0": ["sogro", "sogra"],
  "1,1": ["cunhado", "cunhada"],
};

const CO_IN_LAW: Stem = ["concunhado", "concunhada", null];
const SPOUSE: Stem = ["marido", "esposa", "cônjuge"];
const PARTNER: Stem = ["companheiro", "companheira", null];

const pick = (pair: Pair, gender: Gender): string =>
  gender === "m" ? pair[0] : pair[1];

const counter = (value: number, gender: Gender): string =>
  `${value}.${gender === "m" ? "º" : "ª"}`;

/** 2 => " de 2.º grau"; the first degree goes unsaid. */
const degree = (value: number): string =>
  value > 1 ? ` de ${value}.º grau` : "";

/** From the second generation on: "avô", "bisavô", …, "11.º avô". */
const distant = (
  word: Pair,
  prefixes: readonly string[],
  generations: number,
  gender: Gender
): string => {
  const prefix = prefixes[generations];
  return prefix === undefined
    ? `${counter(generations - 1, gender)} ${pick(word, gender)}`
    : `${prefix}${pick(word, gender)}`;
};

const ancestor = (generations: number, gender: Gender): string =>
  generations === 1
    ? pick(PARENT, gender)
    : distant(GRANDPARENT, ANCESTOR_PREFIXES, generations, gender);

const descendant = (generations: number, gender: Gender): string =>
  generations === 1
    ? pick(CHILD, gender)
    : distant(GRANDCHILD, DESCENDANT_PREFIXES, generations, gender);

const collateral = (up: number, down: number, gender: Gender): string => {
  if (up === down) {
    return up === 1
      ? pick(SIBLING, gender)
      : `${pick(COUSIN, gender)}${degree(up - 1)}`;
  }
  if (up > down) {
    const older = up - down > 1 ? `-${ancestor(up - down, gender)}` : "";
    return `${pick(UNCLE, gender)}${older}${degree(down)}`;
  }
  const younger = down - up > 1 ? `-${descendant(down - up, gender)}` : "";
  return `${pick(NEPHEW, gender)}${younger}${degree(up)}`;
};

const plain = (up: number, down: number, gender: Gender): string => {
  if (down === 0) {
    return ancestor(up, gender);
  }
  return up === 0 ? descendant(down, gender) : collateral(up, down, gender);
};

const term = (
  up: number,
  down: number,
  gender: Gender,
  extra: TermExtra | null
): string => {
  const base = plain(up, down, gender);
  if (extra === null) {
    return base;
  }
  if (extra === "step" || extra === "in-law") {
    const own = (extra === "step" ? STEP : IN_LAW)[`${up},${down}`];
    return own ? pick(own, gender) : `${base} por afinidade`;
  }
  if (extra === "half") {
    return `${gender === "m" ? "meio" : "meia"}-${base}`;
  }
  return extra === "adopted"
    ? `${base} ${gender === "m" ? "adotivo" : "adotiva"}`
    : `${base} de criação`;
};

const bothGenders = (build: (gender: Gender) => string, form: Form): string =>
  form === "n" ? `${build("m")}/${build("f")}` : build(form);

export const portuguese: Lang = {
  byMarriage: (text) => `${text} por afinidade`,
  coInLaw: (form) => pickGendered(CO_IN_LAW, form, (word) => word),
  guardian: "tutor/tutora",
  lineage: (up, down, form, extra) =>
    bothGenders((gender) => term(up, down, gender, extra), form),
  partner: (form, married) =>
    pickGendered(married ? SPOUSE : PARTNER, form, (word) => word),
  qualifier: {
    adopted: "por adoção",
    foster: "por criação",
    guardian: "por tutela",
    step: "por afinidade",
  },
  self: "a mesma pessoa",
  ward: "tutelado/tutelada",
};
