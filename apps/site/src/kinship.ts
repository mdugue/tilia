/**
 * Names a blood relationship from the generations between two people and
 * their closest common ancestors, the way the app names it (tree-utile,
 * `packages/core/src/kinship/relations.ts`): "Cousin 2. Grades",
 * "Großneffe 2. Grades", "first cousin twice removed". Up to two "Ur" or
 * "great" are written out, from three on they are counted ("3×-Urgroßvater",
 * "3rd great-grandfather"). Runs on the build and in the visitor's browser.
 */

export type KinSex = "F" | "M";

/** Generations from you up to the common ancestors, and from there down to the other. */
export interface KinSteps {
  down: number;
  up: number;
}

/** "Ur", "Urur", from three on counted: "3×-Ur". */
const urDe = (count: number): string => {
  if (count <= 0) {
    return "";
  }
  return count <= 2 ? `Ur${"ur".repeat(count - 1)}` : `${count}×-Ur`;
};

const lowerFirst = (text: string): string =>
  text.charAt(0).toLowerCase() + text.slice(1);

/** "Großonkel", "Urgroßonkel": `greats` steps beyond the plain word. */
const grandDe = (greats: number, word: string): string => {
  if (greats === 0) {
    return word;
  }
  const ur = urDe(greats - 1);
  return ur ? `${ur}groß${lowerFirst(word)}` : `Groß${lowerFirst(word)}`;
};

const grade = (word: string, number: number): string =>
  number >= 2 ? `${word} ${number}. Grades` : word;

const pick = (sex: KinSex, male: string, female: string): string =>
  sex === "M" ? male : female;

export const kinTermDe = ({ down, up }: KinSteps, sex: KinSex): string => {
  if (up === 0 && down === 0) {
    return "";
  }
  if (up === 0) {
    const child = pick(sex, "Sohn", "Tochter");
    const grandchild = pick(sex, "Enkel", "Enkelin");
    if (down === 1) {
      return child;
    }
    const ur = urDe(down - 2);
    return ur ? `${ur}${lowerFirst(grandchild)}` : grandchild;
  }
  if (down === 0) {
    if (up === 1) {
      return pick(sex, "Vater", "Mutter");
    }
    const ur = urDe(up - 2);
    const grand = pick(sex, "Großvater", "Großmutter");
    return ur ? `${ur}${lowerFirst(grand)}` : grand;
  }
  if (up === 1 && down === 1) {
    return pick(sex, "Bruder", "Schwester");
  }
  const nearer = Math.min(up, down);
  const greats = Math.abs(up - down) - 1;
  if (up === down) {
    return grade(pick(sex, "Cousin", "Cousine"), up - 1);
  }
  const word =
    up > down ? pick(sex, "Onkel", "Tante") : pick(sex, "Neffe", "Nichte");
  return grade(grandDe(greats, word), nearer);
};

const ORDINALS = ["", "first", "second", "third", "fourth", "fifth", "sixth"];

const ordinal = (number: number): string => {
  const word = ORDINALS[number];
  if (word) {
    return word;
  }
  const tens = number % 100;
  if (tens >= 11 && tens <= 13) {
    return `${number}th`;
  }
  const suffixes: Readonly<Record<number, string>> = {
    1: "st",
    2: "nd",
    3: "rd",
  };
  return `${number}${suffixes[number % 10] ?? "th"}`;
};

const shortOrdinal = (number: number): string => {
  const tens = number % 100;
  if (tens >= 11 && tens <= 13) {
    return `${number}th`;
  }
  const suffixes: Readonly<Record<number, string>> = {
    1: "st",
    2: "nd",
    3: "rd",
  };
  return `${number}${suffixes[number % 10] ?? "th"}`;
};

/** "great-", "great-great-", "3rd great-". */
const greatEn = (count: number): string => {
  if (count <= 0) {
    return "";
  }
  return count <= 2 ? "great-".repeat(count) : `${shortOrdinal(count)} great-`;
};

const REMOVED = ["", "once", "twice", "three times"];

export const kinTermEn = ({ down, up }: KinSteps, sex: KinSex): string => {
  if (up === 0 && down === 0) {
    return "";
  }
  if (up === 0) {
    const child = pick(sex, "son", "daughter");
    return down === 1 ? child : `${greatEn(down - 2)}grand${child}`;
  }
  if (down === 0) {
    const parent = pick(sex, "father", "mother");
    return up === 1 ? parent : `${greatEn(up - 2)}grand${parent}`;
  }
  if (up === 1 && down === 1) {
    return pick(sex, "brother", "sister");
  }
  if (up === 1 || down === 1) {
    const word =
      up > down ? pick(sex, "uncle", "aunt") : pick(sex, "nephew", "niece");
    return `${greatEn(Math.abs(up - down) - 1)}${word}`;
  }
  const cousin = `${ordinal(Math.min(up, down) - 1)} cousin`;
  const removed = Math.abs(up - down);
  if (removed === 0) {
    return cousin;
  }
  return `${cousin} ${REMOVED[removed] ?? `${removed} times`} removed`;
};

/** The degree of kinship under § 1589 BGB: the births between the two. */
export const kinDegree = ({ down, up }: KinSteps): number => up + down;

/** In direct line one descends from the other; otherwise in the collateral line. */
export const isDirectLine = ({ down, up }: KinSteps): boolean =>
  up === 0 || down === 0;
