import { pickGendered } from "./lang";
import type { Form, Gender, Lang, Stem, TermExtra } from "./lang";

/*
 * Spanish kinship terms.
 *
 * Direct line: padre, abuelo, bisabuelo, tatarabuelo, trastatarabuelo and
 * from there the genealogists' count: "5.º abuelo" (the abuelo is the
 * first, so the count is one less than the generations). Descendants
 * mirror it: hijo, nieto, bisnieto, tataranieto, trastataranieto,
 * "5.º nieto".
 *
 * Collateral relatives follow the established "primo segundo" system. With
 * up = generations from A to the common ancestor and down = generations
 * from there to B:
 *
 *   up = down       hermano (1) or primo; from the second degree on with an
 *                   ordinal: primo segundo (3,3), primo tercero (4,4)
 *   up > down       tío, further up "tío abuelo", "tío bisabuelo"; the
 *                   ordinal counts `down`: (3,2) parent's first cousin =
 *                   "tío segundo", (4,2) = "tío abuelo segundo"
 *   up < down       sobrino, "sobrino nieto", …; the ordinal counts `up`:
 *                   (2,3) first cousin's child = "sobrino segundo"
 *
 * Spanish has no neutral nouns for relatives, so an unknown sex reads
 * "padre/madre".
 */

type Pair = readonly [male: string, female: string];

const ANCESTORS: readonly Pair[] = [
  ["padre", "madre"],
  ["abuelo", "abuela"],
  ["bisabuelo", "bisabuela"],
  ["tatarabuelo", "tatarabuela"],
  ["trastatarabuelo", "trastatarabuela"],
];

const DESCENDANTS: readonly Pair[] = [
  ["hijo", "hija"],
  ["nieto", "nieta"],
  ["bisnieto", "bisnieta"],
  ["tataranieto", "tataranieta"],
  ["trastataranieto", "trastataranieta"],
];

const SIBLING: Pair = ["hermano", "hermana"];
const COUSIN: Pair = ["primo", "prima"];
const UNCLE: Pair = ["tío", "tía"];
const NEPHEW: Pair = ["sobrino", "sobrina"];

const STEP: Record<string, Pair> = {
  "0,1": ["hijastro", "hijastra"],
  "0,2": ["nietastro", "nietastra"],
  "1,0": ["padrastro", "madrastra"],
  "1,1": ["hermanastro", "hermanastra"],
  "2,0": ["abuelastro", "abuelastra"],
};

const IN_LAW: Record<string, Pair> = {
  "0,1": ["yerno", "nuera"],
  "1,0": ["suegro", "suegra"],
  "1,1": ["cuñado", "cuñada"],
};

const CO_IN_LAW: Stem = ["concuñado", "concuñada", null];
const SPOUSE: Stem = ["esposo", "esposa", "cónyuge"];
const PARTNER: Stem = ["pareja", "pareja", "pareja"];

const ORDINALS = [
  "",
  "",
  "segundo",
  "tercero",
  "cuarto",
  "quinto",
  "sexto",
  "séptimo",
  "octavo",
  "noveno",
  "décimo",
];

const FINAL_O = /o$/u;

const pick = (pair: Pair, gender: Gender): string =>
  gender === "m" ? pair[0] : pair[1];

/** "político" => "política". */
const agree = (adjective: string, gender: Gender): string =>
  gender === "m" ? adjective : adjective.replace(FINAL_O, "a");

const counter = (value: number, gender: Gender): string =>
  `${value}.${gender === "m" ? "º" : "ª"}`;

/** 2 => " segundo"; the first degree goes unsaid. */
const degree = (value: number, gender: Gender): string => {
  if (value <= 1) {
    return "";
  }
  const word = ORDINALS[value];
  return ` ${word === undefined ? counter(value, gender) : agree(word, gender)}`;
};

const direct = (
  words: readonly Pair[],
  generations: number,
  gender: Gender
): string => {
  const pair = words[generations - 1];
  if (pair) {
    return pick(pair, gender);
  }
  // "5.º abuelo": the abuelo himself is the first.
  const base = words[1] ?? words[0];
  return `${counter(generations - 1, gender)} ${base ? pick(base, gender) : ""}`;
};

const collateral = (up: number, down: number, gender: Gender): string => {
  if (up === down) {
    return up === 1
      ? pick(SIBLING, gender)
      : `${pick(COUSIN, gender)}${degree(up - 1, gender)}`;
  }
  if (up > down) {
    const older =
      up - down > 1 ? ` ${direct(ANCESTORS, up - down, gender)}` : "";
    return `${pick(UNCLE, gender)}${older}${degree(down, gender)}`;
  }
  const younger =
    down - up > 1 ? ` ${direct(DESCENDANTS, down - up, gender)}` : "";
  return `${pick(NEPHEW, gender)}${younger}${degree(up, gender)}`;
};

const plain = (up: number, down: number, gender: Gender): string => {
  if (down === 0) {
    return direct(ANCESTORS, up, gender);
  }
  return up === 0
    ? direct(DESCENDANTS, down, gender)
    : collateral(up, down, gender);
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
    return own ? pick(own, gender) : `${base} ${agree("político", gender)}`;
  }
  if (extra === "half") {
    return `${agree("medio", gender)} ${base}`;
  }
  return extra === "adopted"
    ? `${base} ${agree("adoptivo", gender)}`
    : `${base} de acogida`;
};

const bothGenders = (build: (gender: Gender) => string, form: Form): string =>
  form === "n" ? `${build("m")}/${build("f")}` : build(form);

export const spanish: Lang = {
  byMarriage: (text, form) =>
    form === "n"
      ? `${text} por afinidad`
      : `${text} ${agree("político", form)}`,
  coInLaw: (form) => pickGendered(CO_IN_LAW, form, (word) => word),
  guardian: "tutor/tutora",
  lineage: (up, down, form, extra) =>
    bothGenders((gender) => term(up, down, gender, extra), form),
  partner: (form, married) =>
    pickGendered(married ? SPOUSE : PARTNER, form, (word) => word),
  qualifier: {
    adopted: "por adopción",
    foster: "por acogimiento",
    guardian: "por tutela",
    step: "por familia reconstituida",
  },
  self: "la misma persona",
  ward: "pupilo/pupila",
};
