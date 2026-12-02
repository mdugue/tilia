import {
  addName,
  fromCanonical,
  personNames,
  setPrimaryName,
  updateName,
} from "@tilia/core";
import type { NameType, PersonName, TreeSnapshot, Tx } from "@tilia/core";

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

const text = (value: string): string | null => value.trim() || null;

/**
 * Adds or updates a name and keeps exactly one primary name per person.
 * Returns the name id.
 */
export const saveName = (
  tx: Tx,
  snapshot: TreeSnapshot,
  personId: string,
  draft: NameDraft,
  nameId?: string
): string => {
  const existing = snapshot.namesByPerson.get(personId) ?? [];
  const current = existing.find((name) => name.id === nameId);
  const isPrimary = draft.isPrimary || existing.length === 0;
  const fields = {
    callName: text(draft.callName),
    given: text(draft.given),
    isPrimary,
    language: text(draft.language),
    nickname: text(draft.nickname),
    prefix: text(draft.prefix),
    suffix: text(draft.suffix),
    surname: text(draft.surname),
    surnamePrefix: text(draft.surnamePrefix),
    type: draft.type,
  };
  let savedId = current?.id;
  if (current) {
    updateName(tx, current.id, {
      ...fields,
      date: current.dateValue ? fromCanonical(current.dateValue) : null,
      sortOrder: current.sortOrder,
    });
  } else {
    savedId = addName(tx, personId, {
      ...fields,
      sortOrder: Math.max(
        existing.length,
        ...existing.map((name) => name.sortOrder + 1)
      ),
    });
  }
  const id = savedId ?? "";
  const others = existing.filter((name) => name.id !== id);
  if (isPrimary) {
    setPrimaryName(
      tx,
      others.filter((name) => name.isPrimary).map((name) => name.id),
      id
    );
  } else if (current?.isPrimary && others[0]) {
    setPrimaryName(tx, [others[0].id], others[0].id);
  }
  return id;
};

/**
 * Deletes a name; the last one stays. When the primary name goes, the next
 * one takes over. Returns false when nothing was deleted.
 */
export const removeName = (
  tx: Tx,
  snapshot: TreeSnapshot,
  personId: string,
  nameId: string
): boolean => {
  const existing = snapshot.namesByPerson.get(personId) ?? [];
  const target = existing.find((name) => name.id === nameId);
  const next = existing.find((name) => name.id !== nameId);
  if (!(target && next)) {
    return false;
  }
  tx.remove(personNames, nameId);
  if (target.isPrimary) {
    setPrimaryName(tx, [next.id], next.id);
  }
  return true;
};
