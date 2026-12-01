import { pickGendered } from "./lang";
import type { Gender, Lang, Stem, TermExtra } from "./lang";

/*
 * French kinship terms.
 *
 * Direct line: père, grand-père, arrière-grand-père,
 * arrière-arrière-grand-père and from the third "arrière" on a counter:
 * "3× arrière-grand-père". The same prefixes apply to petit-fils,
 * grand-oncle and petit-neveu.
 *
 * Collateral relatives: the two established names "cousin germain" (2,2)
 * and "cousin issu de germains" (3,3), beyond that the degree as
 * genealogists count it: "cousin au 3e degré". With up = generations from
 * A to the common ancestor and down = generations from there to B:
 *
 *   up > down       oncle, grand-oncle, arrière-grand-oncle; `down` > 1 is
 *                   the degree: (3,2) parent's first cousin = "oncle au 2e
 *                   degré"
 *   up < down       neveu, petit-neveu, …; `up` > 1 is the degree: (2,3)
 *                   first cousin's child = "neveu au 2e degré"
 *
 * "Beau-père" is both the stepfather and the father-in-law, as in everyday
 * French; more distant step and in-law relatives are "par alliance".
 */

const PARENT: Stem = ["père", "mère", "parent"];
const GRANDPARENT: Stem = ["grand-père", "grand-mère", "grand-parent"];
const CHILD: Stem = ["fils", "fille", "enfant"];
const GRANDCHILD: Stem = ["petit-fils", "petite-fille", "petit-enfant"];
const SIBLING: Stem = ["frère", "sœur", null];
const UNCLE: Stem = ["oncle", "tante", null];
const GREAT_UNCLE: Stem = ["grand-oncle", "grand-tante", null];
const NEPHEW: Stem = ["neveu", "nièce", null];
const GREAT_NEPHEW: Stem = ["petit-neveu", "petite-nièce", null];
const COUSIN: Stem = ["cousin", "cousine", null];
const FIRST_COUSIN: Stem = ["cousin germain", "cousine germaine", null];
const SECOND_COUSIN: Stem = [
  "cousin issu de germains",
  "cousine issue de germains",
  null,
];

const PARENT_IN_LAW: Stem = ["beau-père", "belle-mère", "beau-parent"];
const SIBLING_IN_LAW: Stem = ["beau-frère", "belle-sœur", null];

const STEP: Record<string, Stem> = {
  "0,1": ["beau-fils", "belle-fille", null],
  "1,0": PARENT_IN_LAW,
  "1,1": ["quasi-frère", "quasi-sœur", null],
};

const IN_LAW: Record<string, Stem> = {
  "0,1": ["gendre", "belle-fille", null],
  "1,0": PARENT_IN_LAW,
  "1,1": SIBLING_IN_LAW,
};

const SPOUSE: Stem = ["époux", "épouse", null];
const PARTNER: Stem = ["compagnon", "compagne", null];

const GREAT_PREFIXES = ["", "arrière-", "arrière-arrière-"];
const SECOND_COUSIN_DEGREE = 2;

/** 0 => "", 1 => "arrière-", 2 => "arrière-arrière-", 3 => "3× arrière-". */
const great = (count: number): string =>
  GREAT_PREFIXES[count] ?? `${count}× arrière-`;

/** 2 => " au 2e degré"; the first degree goes unsaid. */
const degree = (value: number): string =>
  value > 1 ? ` au ${value}e degré` : "";

interface Shape {
  stem: Stem;
  prefix: string;
  suffix: string;
}

const cousinShape = (cousinDegree: number): Shape => {
  if (cousinDegree === 1) {
    return { prefix: "", stem: FIRST_COUSIN, suffix: "" };
  }
  return cousinDegree === SECOND_COUSIN_DEGREE
    ? { prefix: "", stem: SECOND_COUSIN, suffix: "" }
    : { prefix: "", stem: COUSIN, suffix: degree(cousinDegree) };
};

/** One generation: the plain word; from two on: the "grand" word, prefixed. */
const generationShape = (
  generations: number,
  near: Stem,
  far: Stem,
  suffix: string
): Shape =>
  generations === 1
    ? { prefix: "", stem: near, suffix }
    : { prefix: great(generations - 2), stem: far, suffix };

const shapeOf = (up: number, down: number): Shape => {
  if (down === 0) {
    return generationShape(up, PARENT, GRANDPARENT, "");
  }
  if (up === 0) {
    return generationShape(down, CHILD, GRANDCHILD, "");
  }
  if (up === down) {
    return up === 1
      ? { prefix: "", stem: SIBLING, suffix: "" }
      : cousinShape(up - 1);
  }
  return up > down
    ? generationShape(up - down, UNCLE, GREAT_UNCLE, degree(down))
    : generationShape(down - up, NEPHEW, GREAT_NEPHEW, degree(up));
};

const withExtra = (
  word: string,
  gender: Gender,
  extra: TermExtra | null
): string => {
  if (extra === null) {
    return word;
  }
  if (extra === "half") {
    return `demi-${word}`;
  }
  if (extra === "adopted") {
    return `${word} ${gender === "m" ? "adoptif" : "adoptive"}`;
  }
  return extra === "foster" ? `${word} d’accueil` : `${word} par alliance`;
};

const lineage: Lang["lineage"] = (up, down, form, extra) => {
  const own =
    extra === "step" || extra === "in-law"
      ? (extra === "step" ? STEP : IN_LAW)[`${up},${down}`]
      : undefined;
  if (own) {
    return pickGendered(own, form, (word) => word);
  }
  const shape = shapeOf(up, down);
  return pickGendered(shape.stem, form, (word, gender) =>
    withExtra(`${shape.prefix}${word}${shape.suffix}`, gender, extra)
  );
};

export const french: Lang = {
  byMarriage: (text) => `${text} par alliance`,
  coInLaw: (form) => pickGendered(SIBLING_IN_LAW, form, (word) => word),
  guardian: "tuteur/tutrice",
  lineage,
  partner: (form, married) =>
    pickGendered(married ? SPOUSE : PARTNER, form, (word) => word),
  qualifier: {
    adopted: "par adoption",
    foster: "par accueil familial",
    guardian: "par tutelle",
    step: "par famille recomposée",
  },
  self: "la même personne",
  ward: "pupille",
};
