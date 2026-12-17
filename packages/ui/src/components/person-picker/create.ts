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

/** "geb.", "geborene", "née", "nascida": the birth name follows. */
const BORN = /\s+(?:geb\.?|geborene|gebor\.|n[ée]e|nascida)\s+/iu;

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
  const birthSurname = born?.trim();
  if (!birthSurname || rest.length > 0) {
    return [nameFromText(text)];
  }
  const married = nameFromText(used);
  // "Schröder, Maria geb. Müller" and "Maria Schröder geb. Müller" alike;
  // a married name without given names ("Schröder geb. Müller") is one word.
  const given = married.surname === null ? null : married.given;
  const marriedSurname = married.surname ?? married.given;
  return [
    { given, surname: birthSurname, type: "birth" },
    ...(marriedSurname
      ? [{ given, surname: marriedSurname, type: "married" as const }]
      : []),
  ];
};
