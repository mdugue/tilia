import { isWrittenTogether } from "../../snapshot/name-order.ts";

/** The tags of a name's pieces and the part each holds, in GEDCOM order. */
export const NAME_PIECES = [
  ["NPFX", "prefix"],
  ["GIVN", "given"],
  ["NICK", "nickname"],
  ["SPFX", "surnamePrefix"],
  ["SURN", "surname"],
  ["NSFX", "suffix"],
] as const;

export interface NameParts {
  surnameFirst?: boolean | null;
  prefix?: string | null;
  given?: string | null;
  surnamePrefix?: string | null;
  surname?: string | null;
  suffix?: string | null;
}

const NAME_VALUE =
  /^(?<before>[^/]*)(?:\/(?<surname>[^/]*)(?:\/(?<after>.*))?)?$/su;
const STARRED = /(?<name>[^\s*_]+)\*/u;
const UNDERLINED = /_(?<name>[^\s_]+)_/u;
const SPACES = /\s+/gu;

const clean = (text: string | undefined): string | null =>
  text?.replaceAll(SPACES, " ").trim() || null;

/**
 * A surname that begins with a particle: "von Siemens", "van der Berg",
 * "zu Wied", "da Silva". Only particles written in lower case count; a
 * capital ("De Jong", "Van Buren") makes the word part of the name.
 */
const PARTICLE_SURNAME =
  /^(?<prefix>(?:von|vom|zu|zur|zum|van|de|ten|ter|te|af|av|da|das|do|dos|di|del|della|degli|dei|du|des|auf|aus|im|in)(?:\s+(?:und|der|den|dem|des|de|het|la|las|los|zu|zur|zum))*|v\.(?:\s?d\.)?)\s+(?<rest>\p{Lu}.*)$/u;

/** "von Siemens" as particle and name, or null when there is no particle. */
export const splitSurnamePrefix = (
  surname: string | null | undefined
): { surnamePrefix: string; surname: string } | null => {
  const groups = PARTICLE_SURNAME.exec(surname?.trim() ?? "")?.groups;
  return groups?.prefix && groups.rest
    ? { surname: groups.rest, surnamePrefix: groups.prefix }
    : null;
};

/**
 * Words that follow a name as its suffix: "jr.", "sen.", "d. Ä.", and a
 * roman numeral in capitals ("III"), so that "Xi" stays a given name.
 */
const SUFFIX_WORD = /^(?:jr|jun|junior|sr|sen|senior|d\.\s?ä|d\.\s?j)\.?$/iu;
const ROMAN_NUMERAL = /^[IVX]+\.?$/u;

export interface ParsedNameValue {
  given: string | null;
  surname: string | null;
  suffix: string | null;
  surnameFirst: boolean;
}

/**
 * Splits `Given /Surname/ Suffix`; a value without slashes is all given.
 * A name that begins with its surname, `/孔/德庸` or `/Nagy/ Imre`, is a
 * family name first: what follows is the given name, unless it reads as a
 * suffix ("/Müller/ sen.").
 */
export const parseNameValue = (value: string): ParsedNameValue => {
  const groups = NAME_VALUE.exec(value)?.groups;
  if (!groups) {
    return {
      given: clean(value.replaceAll("/", " ")),
      surname: null,
      suffix: null,
      surnameFirst: false,
    };
  }
  const given = clean(groups.before);
  const surname = clean(groups.surname);
  const after = clean(groups.after);
  const surnameFirst =
    given === null &&
    surname !== null &&
    after !== null &&
    !SUFFIX_WORD.test(after) &&
    !ROMAN_NUMERAL.test(after);
  return surnameFirst
    ? { given: after, suffix: null, surname, surnameFirst }
    : { given, suffix: after, surname, surnameFirst };
};

/**
 * Family Tree Maker marks where a surname of several words begins with a
 * backslash and still puts the slashes around the last word alone:
 * `Kraft \zu /Hohenlohe-Oehringen/` is Kraft, of "zu Hohenlohe-Oehringen".
 */
export const joinMarkedSurname = <
  T extends { given: string | null; surname: string | null },
>(
  parsed: T
): T => {
  const at = parsed.given?.indexOf("\\") ?? -1;
  if (parsed.given === null || at === -1) {
    return parsed;
  }
  const marked = parsed.given.slice(at + 1).replaceAll("\\", " ");
  return {
    ...parsed,
    given: clean(parsed.given.slice(0, at)),
    surname: clean(`${marked} ${parsed.surname ?? ""}`),
  };
};

/** A slash in a part ("Anna/Anne") would end the surname: pieces keep it. */
const withoutSlashes = (text: string | null | undefined): string | undefined =>
  text?.replaceAll("/", " ");

/** Builds the `NAME` payload; the inverse of `parseNameValue` plus pieces. */
export const formatNameValue = (parts: NameParts): string => {
  const name = {
    given: withoutSlashes(parts.given),
    prefix: withoutSlashes(parts.prefix),
    suffix: withoutSlashes(parts.suffix),
    surnameFirst: parts.surnameFirst,
  };
  const surname = withoutSlashes(
    [parts.surnamePrefix, parts.surname].filter(Boolean).join(" ")
  );
  if (name.surnameFirst && surname) {
    // "/孔/德庸", "/Nagy/ Imre": the slashes keep the parts apart.
    const between =
      name.given && !isWrittenTogether(surname, name.given) ? " " : "";
    const written = `/${surname}/${between}${name.given ?? ""}`;
    return [name.prefix, written, name.suffix].filter(Boolean).join(" ");
  }
  return [name.prefix, name.given, surname ? `/${surname}/` : "", name.suffix]
    .filter(Boolean)
    .join(" ");
};

/**
 * German "Rufname" conventions: the call name is marked with a trailing
 * asterisk ("Johann Georg* Friedrich") or wrapped in underscores.
 */
export const extractCallName = (
  given: string | null
): { given: string | null; callName: string | null } => {
  if (given === null) {
    return { callName: null, given };
  }
  const starred = STARRED.exec(given);
  if (starred?.groups?.name) {
    return {
      callName: starred.groups.name,
      given: clean(given.replace(starred[0], starred.groups.name)),
    };
  }
  const underlined = UNDERLINED.exec(given);
  if (underlined?.groups?.name) {
    return {
      callName: underlined.groups.name,
      given: clean(given.replace(underlined[0], underlined.groups.name)),
    };
  }
  return { callName: null, given };
};
