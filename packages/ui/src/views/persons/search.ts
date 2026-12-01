import { birthOf, deathOf, targetKey } from "@tilia/core";
import type { LifeEvent, TreeSnapshot } from "@tilia/core";

import { searchKey } from "../../lib/search";
import type { SearchEntry, SearchText } from "../../lib/search";

/** Where a text of a person stands; `FoundLine` of the register names it. */
export const ORIGIN = {
  citation: "citation",
  event: "event",
  note: "note",
} as const;

const SEPARATOR = ", ";

const present = (parts: readonly (string | null | undefined)[]): string[] =>
  parts.filter((part): part is string => Boolean(part?.trim()));

const remark = (origin: string, text: string): SearchText => ({
  fact: false,
  key: searchKey(text),
  origin,
  text,
});

const nameKeyOf = (snapshot: TreeSnapshot, personId: string): string =>
  searchKey(
    (snapshot.namesByPerson.get(personId) ?? [])
      .flatMap((name) => [
        name.given,
        name.callName,
        name.nickname,
        name.surnamePrefix,
        name.surname,
      ])
      .filter(Boolean)
      .join(" ")
  );

/**
 * What the persons register is searched by: the names of every person and
 * the texts recorded for them, in their events, notes and findings. Built
 * for the first search of a snapshot, not with the rows: it holds a search
 * key of every text.
 */
export const buildPersonSearchIndex = (
  snapshot: TreeSnapshot
): SearchEntry[] => {
  // A note or finding can be linked to several records; its key is built once.
  const remarksByTarget = new Map<string, readonly SearchText[]>();
  const remarksOf = (key: ReturnType<typeof targetKey>) => {
    const known = remarksByTarget.get(key);
    if (known) {
      return known;
    }
    const remarks = [
      ...(snapshot.notesByTarget.get(key) ?? []).map((note) =>
        remark(ORIGIN.note, note.body)
      ),
      ...(snapshot.citationLinksByTarget.get(key) ?? []).flatMap((link) => {
        const citation = snapshot.citations.get(link.citationId);
        return present([citation?.transcription, citation?.note]).map((text) =>
          remark(ORIGIN.citation, text)
        );
      }),
    ];
    remarksByTarget.set(key, remarks);
    return remarks;
  };
  const placeName = (event: LifeEvent | undefined): string =>
    (event?.placeId && snapshot.places.get(event.placeId)?.name) || "";

  const entryOf = (personId: string): SearchEntry => {
    // Birth and death have their own columns, place included.
    const birth = birthOf(snapshot, personId);
    const death = deathOf(snapshot, personId);
    const facts: SearchText[] = [];
    const remarks = [...remarksOf(targetKey("person", personId))];
    for (const name of snapshot.namesByPerson.get(personId) ?? []) {
      remarks.push(...remarksOf(targetKey("name", name.id)));
    }
    for (const participation of snapshot.participationsByPerson.get(personId) ??
      []) {
      const event = snapshot.events.get(participation.eventId);
      if (event && participation.role === "principal") {
        const inColumn = event.id === birth?.id || event.id === death?.id;
        const text = present([
          event.value,
          event.description,
          inColumn ? "" : placeName(event),
        ]).join(SEPARATOR);
        if (text) {
          facts.push({
            fact: true,
            key: searchKey(text),
            origin: ORIGIN.event,
            originId: event.id,
            text,
          });
        }
        remarks.push(...remarksOf(targetKey("event", event.id)));
      }
    }
    return {
      id: personId,
      nameKey: nameKeyOf(snapshot, personId),
      shownKey: searchKey(`${placeName(birth)} ${placeName(death)}`),
      texts: [...facts, ...remarks],
    };
  };
  return [...snapshot.persons.keys()].map(entryOf);
};
