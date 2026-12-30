import {
  birthOf,
  comparableSex,
  deathOf,
  placeLabel,
  primaryName,
  relativesOf,
  siblingsOf,
} from "@urahn/core";
import type { LifeEvent, Locale, TreeSnapshot } from "@urahn/core";

import type {
  ResearchBrief,
  ResearchFact,
  ResearchPerson,
  ResearchRelation,
} from "./types";

/** More do not make a namesake easier to tell apart. */
const MAX_RELATIVES = 40;

const factOf = (
  snapshot: TreeSnapshot,
  event: LifeEvent | undefined
): ResearchFact => ({
  date: event?.dateValue ?? null,
  place: placeLabel(snapshot, event?.placeId) || null,
});

/** The name to search with: the one at birth, else the primary one. */
const searchNameOf = (snapshot: TreeSnapshot, personId: string) => {
  const names = snapshot.namesByPerson.get(personId) ?? [];
  return (
    names.find((name) => name.type === "birth" || name.type === "maiden") ??
    primaryName(snapshot, personId)
  );
};

/** A person as a search describes them, by the name at birth. */
export const researchPersonOf = (
  snapshot: TreeSnapshot,
  personId: string
): ResearchPerson => {
  const name = searchNameOf(snapshot, personId);
  const surname = [name?.surnamePrefix, name?.surname]
    .filter(Boolean)
    .join(" ");
  return {
    birth: factOf(snapshot, birthOf(snapshot, personId)),
    death: factOf(snapshot, deathOf(snapshot, personId)),
    given: name?.given ?? null,
    sex: comparableSex(snapshot, personId),
    surname: surname || null,
  };
};

const isOpen = (snapshot: TreeSnapshot, personId: string): boolean =>
  snapshot.persons.get(personId)?.isPrivate === false;

/** The relatives a search is told about, in the order of its brief. */
export const briefRelativesOf = (
  snapshot: TreeSnapshot,
  personId: string
): [ResearchRelation, string][] =>
  [
    ...relativesOf(snapshot, personId),
    ...siblingsOf(snapshot, personId).map((id): [ResearchRelation, string] => [
      "sibling",
      id,
    ]),
  ]
    .filter(([, id]) => isOpen(snapshot, id))
    .slice(0, MAX_RELATIVES);

/**
 * What a search is told about a person; `null` where there is too little to
 * search with, or where the person is kept private. Relatives kept private
 * stay out as well.
 */
export const researchBriefOf = (
  snapshot: TreeSnapshot,
  personId: string,
  language: Locale
): ResearchBrief | null => {
  const person = researchPersonOf(snapshot, personId);
  if (!(isOpen(snapshot, personId) && person.surname)) {
    return null;
  }
  return {
    language,
    person,
    relatives: briefRelativesOf(snapshot, personId).map(([relation, id]) => ({
      person: researchPersonOf(snapshot, id),
      relation,
    })),
  };
};
