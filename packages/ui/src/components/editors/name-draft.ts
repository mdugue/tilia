import type { NameType, PersonName } from "@urahn/core";

export interface NameDraft {
  type: NameType;
  prefix: string;
  given: string;
  callName: string;
  nickname: string;
  surnamePrefix: string;
  surname: string;
  suffix: string;
  language: string;
  isPrimary: boolean;
}

export const emptyNameDraft = (isFirst: boolean): NameDraft => ({
  callName: "",
  given: "",
  isPrimary: isFirst,
  language: "",
  nickname: "",
  prefix: "",
  suffix: "",
  surname: "",
  surnamePrefix: "",
  type: isFirst ? "birth" : "married",
});

export const draftFromName = (name: PersonName): NameDraft => ({
  callName: name.callName ?? "",
  given: name.given ?? "",
  isPrimary: name.isPrimary,
  language: name.language ?? "",
  nickname: name.nickname ?? "",
  prefix: name.prefix ?? "",
  suffix: name.suffix ?? "",
  surname: name.surname ?? "",
  surnamePrefix: name.surnamePrefix ?? "",
  type: name.type,
});

/** The single given names, as candidates for the call name. */
export const givenNamesOf = (given: string): string[] =>
  given.split(/\s+/u).filter((part) => part !== "");

/** A call name should be one of the given names (case-insensitive). */
export const isCallNameConsistent = (draft: NameDraft): boolean => {
  const callName = draft.callName.trim().toLowerCase();
  return (
    callName === "" ||
    givenNamesOf(draft.given).some((part) => part.toLowerCase() === callName)
  );
};

const NAME_PARTS = [
  "prefix",
  "given",
  "callName",
  "nickname",
  "surnamePrefix",
  "surname",
  "suffix",
] as const;

export const hasNameParts = (draft: NameDraft): boolean =>
  NAME_PARTS.some((part) => draft[part].trim() !== "");

/** How a name that is being typed reads in a list, like a stored one would. */
export const nameDraftLabel = (draft: NameDraft): string =>
  [draft.prefix, draft.given, draft.surnamePrefix, draft.surname, draft.suffix]
    .map((part) => part.trim())
    .filter((part) => part !== "")
    .join(" ") || draft.nickname.trim();
