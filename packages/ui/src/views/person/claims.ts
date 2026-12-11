import { eventsOfPerson, targetKey } from "@urahn/core";
import type { TreeSnapshot } from "@urahn/core";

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
export const claimsOfPerson = (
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

/** How many citations stand at a statement. */
export const citationCountOf = (
  snapshot: TreeSnapshot,
  target: Target
): number =>
  snapshot.citationLinksByTarget.get(targetKey(target.kind, target.id))
    ?.length ?? 0;
