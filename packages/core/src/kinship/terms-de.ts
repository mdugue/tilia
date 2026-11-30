import { pickForm } from "./lang";
import type { Form, Lang, Stem, TermExtra } from "./lang";

/*
 * German kinship terms.
 *
 * Generation prefixes ("Ur" scheme): Großvater, Urgroßvater, Ururgroßvater
 * and from the third "Ur" on a counter: "3×-Urgroßvater" (= Urururgroßvater).
 * The same prefixes apply to Enkel (Urenkel, Ururenkel, 3×-Urenkel), Onkel /
 * Tante (Großonkel, Urgroßonkel, …) and Neffe / Nichte (Großneffe, …).
 *
 * Collateral relatives follow the established "n. Grades" system instead of
 * the English "removed" wording. With up = generations from A to the common
 * ancestor and down = generations from there to B:
 *
 *   up = down       Geschwister (1) or Cousin/Cousine (up - 1). Grades
 *   up > down       B is in an older generation: [prefix]Onkel/Tante
 *                   `down`. Grades, prefix from the difference up - down
 *                   (1 = none, 2 = Groß, 3 = Urgroß, …)
 *   up < down       B is in a younger generation: [prefix]Neffe/Nichte
 *                   `up`. Grades, prefix from down - up
 *
 * "1. Grades" is implied and omitted. Examples: (3,2) parent's first cousin
 * = "Onkel 2. Grades"; (2,3) first cousin's child = "Neffe 2. Grades";
 * (4,2) grandparent's first cousin = "Großonkel 2. Grades"; (3,3) =
 * "Cousin 2. Grades".
 */

const PARENT: Stem = ["vater", "mutter", "elternteil"];
const CHILD: Stem = ["sohn", "tochter", "kind"];
const GRANDCHILD: Stem = ["enkel", "enkelin", "enkelkind"];
const SIBLING: Stem = ["bruder", "schwester", "geschwisterteil"];
const UNCLE: Stem = ["onkel", "tante", null];
const NEPHEW: Stem = ["neffe", "nichte", null];
const COUSIN: Stem = ["cousin", "cousine", null];
const SIBLING_IN_LAW: Stem = ["schwager", "schwägerin", null];
const CO_SIBLING_IN_LAW: Stem = ["schwippschwager", "schwippschwägerin", null];
const SPOUSE: Stem = ["ehemann", "ehefrau", "ehepartner"];
const PARTNER: Stem = ["partner", "partnerin", null];

const UR_PREFIXES = ["", "ur", "urur"];

/** 0 => "", 1 => "ur", 2 => "urur", n >= 3 => "n×-Ur". */
const urPrefix = (count: number): string =>
  UR_PREFIXES[count] ?? `${count}×-Ur`;

/** 1 => "", 2 => "groß", 3 => "urgroß", 4 => "ururgroß", 5 => "3×-Urgroß". */
const grandPrefix = (generations: number): string =>
  generations <= 1 ? "" : `${urPrefix(generations - 2)}groß`;

interface Shape {
  stem: Stem;
  /** Generation prefix, lower case unless it starts with a counter. */
  generation: string;
  /** "n. Grades"; 1 is implied. */
  degree: number;
}

const directShape = (up: number, down: number): Shape => {
  if (down === 0) {
    return { degree: 1, generation: grandPrefix(up), stem: PARENT };
  }
  if (down === 1) {
    return { degree: 1, generation: "", stem: CHILD };
  }
  return { degree: 1, generation: urPrefix(down - 2), stem: GRANDCHILD };
};

const collateralShape = (up: number, down: number): Shape => {
  if (up === down) {
    return up === 1
      ? { degree: 1, generation: "", stem: SIBLING }
      : { degree: up - 1, generation: "", stem: COUSIN };
  }
  return up > down
    ? { degree: down, generation: grandPrefix(up - down), stem: UNCLE }
    : { degree: up, generation: grandPrefix(down - up), stem: NEPHEW };
};

const EXTRA_PREFIX: Record<TermExtra, string> = {
  adopted: "adoptiv",
  foster: "pflege",
  half: "halb",
  "in-law": "schwieger",
  step: "stief",
};

const STARTS_WITH_DIGIT = /^\d/u;

const capitalize = (word: string): string =>
  word.charAt(0).toUpperCase() + word.slice(1);

/** "stief" + "großvater" => "Stiefgroßvater"; counters get a hyphen. */
const compose = (prefix: string, word: string): string => {
  if (prefix === "") {
    return capitalize(word);
  }
  return STARTS_WITH_DIGIT.test(word)
    ? `${capitalize(prefix)}-${word}`
    : capitalize(prefix + word);
};

const lineage = (
  up: number,
  down: number,
  form: Form,
  extra: TermExtra | null
): string => {
  if (extra === "in-law" && up === 1 && down === 1) {
    return pickForm(SIBLING_IN_LAW, form, capitalize);
  }
  const shape =
    up === 0 || down === 0 ? directShape(up, down) : collateralShape(up, down);
  const prefix = extra === null ? "" : EXTRA_PREFIX[extra];
  const term = pickForm(shape.stem, form, (word) =>
    compose(prefix, shape.generation + word)
  );
  return shape.degree > 1 ? `${term} ${shape.degree}. Grades` : term;
};

export const german: Lang = {
  byMarriage: (term) => `${term} (angeheiratet)`,
  coInLaw: (form) => pickForm(CO_SIBLING_IN_LAW, form, capitalize),
  guardian: "Vormund",
  lineage,
  partner: (form, married) =>
    pickForm(married ? SPOUSE : PARTNER, form, capitalize),
  qualifier: {
    adopted: "über Adoption",
    foster: "über Pflegschaft",
    guardian: "über Vormundschaft",
    step: "über Stieffamilie",
  },
  self: "dieselbe Person",
  ward: "Mündel",
};
