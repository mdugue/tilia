export interface NameParts {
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

/** Splits `Given /Surname/ Suffix`; a value without slashes is all given. */
export const parseNameValue = (
  value: string
): { given: string | null; surname: string | null; suffix: string | null } => {
  const groups = NAME_VALUE.exec(value)?.groups;
  if (!groups) {
    return {
      given: clean(value.replaceAll("/", " ")),
      surname: null,
      suffix: null,
    };
  }
  return {
    given: clean(groups.before),
    suffix: clean(groups.after),
    surname: clean(groups.surname),
  };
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

/** Builds the `NAME` payload; the inverse of `parseNameValue` plus pieces. */
export const formatNameValue = (name: NameParts): string => {
  const surname = [name.surnamePrefix, name.surname].filter(Boolean).join(" ");
  return [
    name.prefix,
    name.given,
    surname === "" ? "" : `/${surname}/`,
    name.suffix,
  ]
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
