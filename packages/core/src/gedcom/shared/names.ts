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
