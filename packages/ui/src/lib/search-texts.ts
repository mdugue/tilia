import { displayName, targetKey } from "@urahn/core";
import type { LifeEvent, TargetKind, TreeSnapshot } from "@urahn/core";

import { searchKey } from "./search";
import type { SearchText } from "./search";

/**
 * The texts the registers are searched by, and where each of them stands.
 * A register says which texts a record has (`views/<register>/search.ts`);
 * `FoundText` names the origin in the line under a hit.
 */
export const ORIGIN = {
  abbreviation: "abbreviation",
  author: "author",
  child: "child",
  citation: "citation",
  description: "description",
  event: "event",
  file: "file",
  linked: "linked",
  name: "name",
  note: "note",
  publication: "publication",
  text: "text",
  transcription: "transcription",
} as const;

export type Origin = (typeof ORIGIN)[keyof typeof ORIGIN];

export const present = (
  parts: readonly (string | null | undefined)[]
): string[] => parts.filter((part): part is string => Boolean(part?.trim()));

/** A fact of the record itself; nothing for an empty text. */
export const fact = (
  origin: Origin,
  text: string | null | undefined,
  originId?: string
): SearchText[] =>
  text?.trim()
    ? [{ fact: true, key: searchKey(text), origin, originId, text }]
    : [];

/** Something said about the record: a note, the wording of a finding. */
export const remark = (
  origin: Origin,
  text: string | null | undefined
): SearchText[] =>
  text?.trim() ? [{ fact: false, key: searchKey(text), origin, text }] : [];

/** Every name of the person as one text each, the primary name first. */
export const personNames = (
  snapshot: TreeSnapshot,
  personId: string
): SearchText[] =>
  (snapshot.namesByPerson.get(personId) ?? []).flatMap((name) => {
    // The call name is mostly one of the given names; it is not said twice.
    const callName =
      name.callName &&
      searchKey(name.given ?? "").includes(searchKey(name.callName))
        ? null
        : name.callName;
    return fact(
      ORIGIN.name,
      present([
        name.given,
        callName,
        name.nickname,
        name.surnamePrefix,
        name.surname,
      ]).join(" ")
    );
  });

const SEPARATOR = ", ";

/** What an event says in words: its value, its description and its place. */
export const eventFact = (
  snapshot: TreeSnapshot,
  event: LifeEvent,
  withPlace: boolean
): SearchText[] =>
  fact(
    ORIGIN.event,
    present([
      event.value,
      event.description,
      withPlace && event.placeId
        ? snapshot.places.get(event.placeId)?.name
        : "",
    ]).join(SEPARATOR),
    event.id
  );

export type RemarksOf = (kind: TargetKind, id: string) => readonly SearchText[];

/**
 * The notes on a record and the wording of the findings that prove it. A
 * note or finding can be linked to several records; its key is built once.
 */
export const remarkReader = (snapshot: TreeSnapshot): RemarksOf => {
  const known = new Map<string, readonly SearchText[]>();
  return (kind, id) => {
    const key = targetKey(kind, id);
    const before = known.get(key);
    if (before) {
      return before;
    }
    const remarks = [
      ...(snapshot.notesByTarget.get(key) ?? []).flatMap((note) =>
        remark(ORIGIN.note, note.body)
      ),
      ...(snapshot.citationLinksByTarget.get(key) ?? []).flatMap((link) => {
        const citation = snapshot.citations.get(link.citationId);
        return [
          ...remark(ORIGIN.citation, citation?.transcription),
          ...remark(ORIGIN.citation, citation?.note),
        ];
      }),
    ];
    known.set(key, remarks);
    return remarks;
  };
};

/** The name a linked record goes by, for the kinds a register row can name. */
export const recordName = (
  snapshot: TreeSnapshot,
  kind: TargetKind,
  id: string
): string => {
  if (kind === "person") {
    return snapshot.persons.has(id) ? displayName(snapshot, id) : "";
  }
  if (kind === "family") {
    return (snapshot.partnersByFamily.get(id) ?? [])
      .map((partner) => displayName(snapshot, partner.personId))
      .join(" ∞ ");
  }
  if (kind === "place") {
    return snapshot.places.get(id)?.name ?? "";
  }
  if (kind === "source") {
    return snapshot.sources.get(id)?.title ?? "";
  }
  return "";
};
