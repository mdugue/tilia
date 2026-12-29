import { splitSurnamePrefix } from "@urahn/core";
import type { NameInput } from "@urahn/core";

const SPACE = /\s/u;

/** A surname as a name holds it: "von Berg" is particle and name. */
const surnameParts = (
  surname: string
): Pick<NameInput, "surname" | "surnamePrefix"> =>
  splitSurnamePrefix(surname) ?? { surname: surname || null };

/**
 * Reads a typed name as given names and surname: "Anna Maria Wolf" and
 * "Wolf, Anna Maria" both give Anna Maria as given names. One word alone
 * is a given name. Without a comma the surname is the last word, with the
 * particles right before it: "Anna von der Berg", but "María de los
 * Ángeles García" is a García.
 */
export const nameFromText = (text: string): NameInput => {
  const [before, ...after] = text.split(",").map((part) => part.trim());
  if (after.length > 0) {
    return {
      given: after.join(" ").trim() || null,
      ...surnameParts(before ?? ""),
    };
  }
  const words = text.trim().split(/\s+/u);
  for (const start of words.keys()) {
    const parts = splitSurnamePrefix(words.slice(start).join(" "));
    if (parts && !SPACE.test(parts.surname)) {
      return { given: words.slice(0, start).join(" ") || null, ...parts };
    }
  }
  const surname = words.length > 1 ? words.pop() : undefined;
  return { given: words.join(" ") || null, surname: surname ?? null };
};

/**
 * "geb.", "geborene", "née", "nascida": the birth name follows, also after
 * a comma or in brackets ("Maria Schröder (geb. Müller)").
 */
const BORN = /[\s,(]+(?:geb\.?|geborene|gebor\.|n[ée]e|nascida)\s+/iu;

/** The end of the bracket "geb." stands in, not of one opened after it. */
const BORN_CLOSED = /^(?<surname>[^()]*)\)(?<after>.*)$/u;

/** The text with its "geb." taken out, so the names on both sides are read. */
export const withoutBornMarker = (text: string): string =>
  text.replace(BORN, " ");

/**
 * The names of a person as sources write them: "Maria Schröder geb.
 * Müller" is born Maria Müller, the birth name first, and Maria Schröder
 * by marriage. Without such a word it is the one name of `nameFromText`.
 */
export const namesFromText = (text: string): NameInput[] => {
  const [used = "", born = "", ...rest] = text.split(BORN);
  // "Maria (geb. Müller) Schröder": what follows the bracket belongs to
  // the name in front of it.
  const { surname: birthSurname = born, after = "" } =
    BORN_CLOSED.exec(born)?.groups ?? {};
  if (birthSurname.trim() === "" || rest.length > 0) {
    return [nameFromText(text)];
  }
  const married = nameFromText(`${used} ${after}`);
  const birth: NameInput = {
    given: married.given,
    ...surnameParts(birthSurname.trim()),
    type: "birth",
  };
  // "Anna geb. Lang", as church books write it: one word before the
  // marker is her given name, and the only surname known is her birth one.
  return married.surname === null
    ? [birth]
    : [birth, { ...married, type: "married" }];
};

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
 * comma, with "geb.", or ending in one of the surnames) is the only offer.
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
  if (typed.includes(",") || BORN.test(typed) || surnames.length === 0) {
    return [asTyped];
  }
  const lower = typed.toLocaleLowerCase();
  const [ending] = surnames
    .filter((surname) => lower.endsWith(` ${surname.toLocaleLowerCase()}`))
    .toSorted((a, b) => b.length - a.length);
  if (ending) {
    const start = typed.length - ending.length;
    const turned = `${typed.slice(start)}, ${typed.slice(0, start).trim()}`;
    return [SPACE.test(ending) ? { label: typed, text: turned } : asTyped];
  }
  const withSurname = surnames.map((surname) => ({
    label: `${typed} ${surname}`,
    text: `${surname}, ${typed}`,
  }));
  return SPACE.test(typed)
    ? [asTyped, ...withSurname]
    : [...withSurname, asTyped];
};
