import { primaryName } from "@urahn/core";
import type { TreeSnapshot } from "@urahn/core";

import type { LinkRequest } from "./family-plan";

/** More than two would be a list to read, not a help. */
const MAX_SURNAMES = 2;

/** The surname a person was born with, else the one they are known by. */
const surnameOf = (snapshot: TreeSnapshot, personId: string): string => {
  const names = snapshot.namesByPerson.get(personId) ?? [];
  const born = names.find(
    (name) => name.type === "birth" && name.surname
  )?.surname;
  return (born ?? primaryName(snapshot, personId)?.surname ?? "").trim();
};

const childrenOf = (snapshot: TreeSnapshot, familyId: string): string[] =>
  (snapshot.childrenByFamily.get(familyId) ?? []).map((link) => link.childId);

const partnersOf = (snapshot: TreeSnapshot, familyId: string): string[] =>
  (snapshot.partnersByFamily.get(familyId) ?? []).map(
    (partner) => partner.personId
  );

/**
 * The surnames a new relative most likely has, the likeliest first: a
 * child or a sibling is usually called like the children the family
 * already has, else like one of the parents. Nothing for a partner or a
 * parent, whose names the family does not tell.
 */
export const likelySurnames = (
  snapshot: TreeSnapshot,
  request: LinkRequest | null
): string[] => {
  if (!request) {
    return [];
  }
  let people: string[] = [];
  if (request.kind === "sibling") {
    people = [
      request.personId,
      ...childrenOf(snapshot, request.familyId),
      ...partnersOf(snapshot, request.familyId),
    ];
  } else if (request.kind === "family-child") {
    people = [
      ...childrenOf(snapshot, request.familyId),
      ...partnersOf(snapshot, request.familyId),
    ];
  } else if (request.kind === "child") {
    const { familyId } = request;
    people = familyId
      ? [...childrenOf(snapshot, familyId), ...partnersOf(snapshot, familyId)]
      : [request.personId];
    if (!people.includes(request.personId)) {
      people.push(request.personId);
    }
  }
  const seen = new Set<string>();
  const surnames: string[] = [];
  for (const personId of people) {
    const surname = surnameOf(snapshot, personId);
    const key = surname.toLocaleLowerCase();
    if (surname && !seen.has(key)) {
      seen.add(key);
      surnames.push(surname);
    }
  }
  return surnames.slice(0, MAX_SURNAMES);
};
