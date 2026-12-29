import { primaryName } from "@urahn/core";
import type { TreeSnapshot } from "@urahn/core";

import type { LinkRequest } from "./family-plan";

/** More than two would be a list to read, not a help. */
const MAX_SURNAMES = 2;

/**
 * The surname a person was born with, else the one they are known by, with
 * its particle: the child of an Anna von Berg is a von Berg as well.
 */
const surnameOf = (snapshot: TreeSnapshot, personId: string): string => {
  const names = snapshot.namesByPerson.get(personId) ?? [];
  const name =
    names.find(({ type, surname }) => type === "birth" && surname) ??
    primaryName(snapshot, personId);
  return name?.surname
    ? [name.surnamePrefix, name.surname].filter(Boolean).join(" ").trim()
    : "";
};

const childIdsIn = (snapshot: TreeSnapshot, familyId: string): string[] =>
  (snapshot.childrenByFamily.get(familyId) ?? []).map((link) => link.childId);

const partnerIdsIn = (snapshot: TreeSnapshot, familyId: string): string[] =>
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
  if (
    request?.kind !== "sibling" &&
    request?.kind !== "family-child" &&
    request?.kind !== "child"
  ) {
    return [];
  }
  const family = request.familyId
    ? [
        ...childIdsIn(snapshot, request.familyId),
        ...partnerIdsIn(snapshot, request.familyId),
      ]
    : [];
  const self = request.kind === "family-child" ? [] : [request.personId];
  // A sibling is called like the person first; a child like the children there are.
  const people =
    request.kind === "sibling" ? [...self, ...family] : [...family, ...self];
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
