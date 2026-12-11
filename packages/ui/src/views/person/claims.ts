import { eventsOfPerson, targetKey } from "@urahn/core";
import type { CitationLink, TreeSnapshot } from "@urahn/core";

import type { Target } from "../../components/panels/target-label";

/**
 * A statement about a person that can be cited where it stands on the
 * profile (D-98): the person as a whole (only read, from a file), a name,
 * the parents, a union, an event the person is a principal of.
 */
export type PersonClaim =
  | { kind: "person"; target: Target }
  | { kind: "name"; target: Target; primary: boolean }
  | { kind: "parents"; target: Target; familyId: string }
  | { kind: "union"; target: Target; partnerId: string | null }
  | { kind: "event"; target: Target; eventId: string };

/** Every statement of the profile, in the order the profile shows them. */
const buildClaims = (
  snapshot: TreeSnapshot,
  personId: string
): PersonClaim[] => {
  const claims: PersonClaim[] = [
    { kind: "person", target: { id: personId, kind: "person" } },
  ];
  for (const [index, name] of (
    snapshot.namesByPerson.get(personId) ?? []
  ).entries()) {
    claims.push({
      kind: "name",
      primary: index === 0,
      target: { id: name.id, kind: "name" },
    });
  }
  for (const link of snapshot.familiesByChild.get(personId) ?? []) {
    claims.push({
      familyId: link.familyId,
      kind: "parents",
      target: { id: link.id, kind: "family_child" },
    });
  }
  for (const familyId of snapshot.familiesByPartner.get(personId) ?? []) {
    const partner = (snapshot.partnersByFamily.get(familyId) ?? []).find(
      (entry) => entry.personId !== personId
    );
    claims.push({
      kind: "union",
      partnerId: partner?.personId ?? null,
      target: { id: familyId, kind: "family" },
    });
  }
  const seen = new Set<string>();
  for (const entry of eventsOfPerson(snapshot, personId)) {
    if (entry.role === "principal" && !seen.has(entry.event.id)) {
      seen.add(entry.event.id);
      claims.push({
        eventId: entry.event.id,
        kind: "event",
        target: { id: entry.event.id, kind: "event" },
      });
    }
  }
  return claims;
};

const claimsCache = new WeakMap<TreeSnapshot, Map<string, PersonClaim[]>>();

/**
 * Every statement of the profile, in the order the profile shows them;
 * worked out once per snapshot, as a page asks for it several times.
 */
export const claimsOfPerson = (
  snapshot: TreeSnapshot,
  personId: string
): PersonClaim[] => {
  let byPerson = claimsCache.get(snapshot);
  if (!byPerson) {
    byPerson = new Map();
    claimsCache.set(snapshot, byPerson);
  }
  let claims = byPerson.get(personId);
  if (!claims) {
    claims = buildClaims(snapshot, personId);
    byPerson.set(personId, claims);
  }
  return claims;
};

/** Each citation link at a statement of the profile, with its statement. */
export const citationLinksOfPerson = (
  snapshot: TreeSnapshot,
  personId: string
): { claim: PersonClaim; link: CitationLink }[] =>
  claimsOfPerson(snapshot, personId).flatMap((claim) =>
    (
      snapshot.citationLinksByTarget.get(
        targetKey(claim.target.kind, claim.target.id)
      ) ?? []
    ).map((link) => ({ claim, link }))
  );
