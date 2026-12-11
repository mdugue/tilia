import { citationsFor, targetKey } from "@urahn/core";
import type {
  Citation,
  LifeEvent,
  NameLike,
  PersonName,
  TargetKind,
  TreeSnapshot,
} from "@urahn/core";

import { fact, remark, searchKey } from "./search";
import type { SearchText } from "./search";

/**
 * What the registers read from the tree for their search: the texts that
 * more than one register has. A register lists its own in
 * `views/<register>/search.ts`.
 */

const present = (parts: readonly (string | null | undefined)[]): string[] =>
  parts.filter((part): part is string => Boolean(part?.trim()));

/** The parts of a name a person is searched by, in the order they are read. */
export const nameParts = (name: NameLike): (string | null)[] => [
  name.given ?? null,
  name.callName ?? null,
  name.nickname ?? null,
  name.surnamePrefix ?? null,
  name.surname ?? null,
];

/**
 * A name and its forms in other scripts, each searched by its parts:
 * "Kong" finds 孔德庸.
 */
export const namePartsWithForms = (name: PersonName): (string | null)[][] => [
  nameParts(name),
  ...(name.forms ?? []).map(nameParts),
];

/** Every name of the person as one text each, the primary name first. */
export const personNames = (
  snapshot: TreeSnapshot,
  personId: string
): SearchText[] =>
  (snapshot.namesByPerson.get(personId) ?? []).flatMap((name) => {
    // The call name is mostly one of the given names; it is not said twice.
    const repeated =
      name.callName &&
      searchKey(name.given ?? "").includes(searchKey(name.callName));
    const parts = nameParts(repeated ? { ...name, callName: null } : name);
    // The same name in other scripts is found as well: "Kong" finds 孔德庸.
    const forms = (name.forms ?? []).flatMap((form) =>
      fact("name", present(nameParts(form)).join(" "))
    );
    return [...fact("name", present(parts).join(" ")), ...forms];
  });

const SEPARATOR = ", ";

/** What an event says in words: its value, its description and its place. */
export const eventFact = (
  snapshot: TreeSnapshot,
  event: LifeEvent,
  withPlace: boolean
): SearchText[] =>
  fact(
    "event",
    present([
      event.value,
      event.description,
      withPlace && event.placeId
        ? snapshot.places.get(event.placeId)?.name
        : "",
    ]).join(SEPARATOR),
    event.id
  );

/** What a finding says in words, as remarks on what it proves. */
export const citationRemarks = (citation: Citation): SearchText[] => [
  ...remark("citation", citation.transcription),
  ...remark("citation", citation.note),
];

type RemarksOf = (kind: TargetKind, id: string) => readonly SearchText[];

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
        remark("note", note.body)
      ),
      ...citationsFor(snapshot, kind, id).flatMap(citationRemarks),
    ];
    known.set(key, remarks);
    return remarks;
  };
};
