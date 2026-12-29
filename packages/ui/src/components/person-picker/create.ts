import type { NameInput } from "@urahn/core";

/**
 * Reads a typed name as given names and surname: "Anna Maria Wolf" and
 * "Wolf, Anna Maria" both give Anna Maria as given names. One word alone
 * is a given name.
 */
export const nameFromText = (text: string): NameInput => {
  const [before, ...after] = text.split(",").map((part) => part.trim());
  if (after.length > 0) {
    return {
      given: after.join(" ").trim() || null,
      surname: before || null,
    };
  }
  const words = text.trim().split(/\s+/u);
  const surname = words.length > 1 ? words.pop() : undefined;
  return { given: words.join(" ") || null, surname: surname ?? null };
};

/**
 * "geb.", "geborene", "née", "nascida": the birth name follows, also after
 * a comma or in brackets ("Maria Schröder (geb. Müller)").
 */
const BORN = /[\s,(]+(?:geb\.?|geborene|gebor\.|n[ée]e|nascida)\s+/iu;
const CLOSING_BRACKET = /\)\s*$/u;

/** The text with its "geb." taken out, so the names on both sides are read. */
export const withoutBornMarker = (text: string): string =>
  text.replace(BORN, " ");

/**
 * The names of a person as sources write them: "Maria Schröder geb.
 * Müller" is born Maria Müller, the birth name first, and Maria Schröder
 * by marriage. Without such a word it is the one name of `nameFromText`.
 */
export const namesFromText = (text: string): NameInput[] => {
  const [used = "", born, ...rest] = text.split(BORN);
  const birthSurname = born?.replace(CLOSING_BRACKET, "").trim();
  if (!birthSurname || rest.length > 0) {
    return [nameFromText(text)];
  }
  const married = nameFromText(used);
  // "Anna geb. Lang", as church books write it: one word before the
  // marker is her given name, and the only surname known is her birth one.
  if (married.surname === null) {
    return [{ given: married.given, surname: birthSurname, type: "birth" }];
  }
  return [
    { given: married.given, surname: birthSurname, type: "birth" },
    { given: married.given, surname: married.surname, type: "married" },
  ];
};

const SPACE = /\s/u;

/** A name a new person can be created under. */
export interface NameOffer {
  /** As it is shown: "Anna García López". */
  label: string;
  /**
   * As `namesFromText` reads it right: a surname the family gave stands
   * before a comma, so one of several words stays whole.
   */
  text: string;
}

/**
 * The names a new person can be created under, the likeliest first.
 * Where the surnames the person probably has are known (a child of two
 * parents, a brother or sister), a given name alone is offered with each
 * of them before it is offered bare: "Anna" becomes "Anna Lindner". A
 * text of several words may end in a surname of its own, so it comes
 * first as typed and with the family's surnames after it ("Anna Maria" is
 * as likely as "Anna Schmidt"). A text that names its surname (with a
 * comma, with "geb.", or ending in one of the surnames) stays as it is.
 */
export const namesToCreate = (
  text: string,
  surnames: readonly string[]
): NameOffer[] => {
  const typed = text.trim();
  if (typed === "") {
    return [];
  }
  const asTyped = { label: typed, text: typed };
  const lower = typed.toLocaleLowerCase();
  const named =
    typed.includes(",") ||
    BORN.test(typed) ||
    surnames.some((surname) =>
      lower.endsWith(` ${surname.toLocaleLowerCase()}`)
    );
  if (named || surnames.length === 0) {
    return [asTyped];
  }
  const withSurname = surnames.map((surname) => ({
    label: `${typed} ${surname}`,
    text: `${surname}, ${typed}`,
  }));
  return SPACE.test(typed)
    ? [asTyped, ...withSurname]
    : [...withSurname, asTyped];
};
