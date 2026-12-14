import { ancestorsOf, descendantsOf, targetKey } from "@urahn/core";
import type { LifeEvent, TreeSnapshot } from "@urahn/core";

import type { Target } from "../../components/panels/target-label";
import { claimsOfPerson } from "../person/claims";

/** Whose statements a citation is to prove: one person, or their line. */
export const PROVE_SCOPES = ["person", "descendants", "ancestors"] as const;
export type ProveScope = (typeof PROVE_SCOPES)[number];

/**
 * The statements of one kind that are not cited by the citation yet: all
 * names, all parents, all unions, or all events of one type.
 */
export interface ClaimGroup {
  /** `name`, `parents`, `union`, or `event:<type>:<own label>`. */
  key: string;
  kind: "name" | "parents" | "union" | "event";
  /** An event of the group, for its title. */
  event?: LifeEvent;
  targets: Target[];
}

export interface ProveCandidates {
  /** How many persons the scope takes in, the chosen one included. */
  persons: number;
  /** The statements to cite, by kind, in the order of a profile. */
  groups: ClaimGroup[];
  /** Statements in scope that the citation proves already. */
  cited: number;
}

const FIXED_ORDER = ["name", "parents", "union"] as const;

/**
 * The persons a scope takes in. The line below a person brings the
 * partners of its members along, because a family chart names them too.
 */
export const personsInScope = (
  snapshot: TreeSnapshot,
  personId: string,
  scope: ProveScope
): string[] => {
  if (scope === "person") {
    return [personId];
  }
  if (scope === "ancestors") {
    return [personId, ...ancestorsOf(snapshot, personId).keys()];
  }
  const line = [personId, ...descendantsOf(snapshot, personId).keys()];
  const persons = new Set(line);
  for (const member of line) {
    for (const familyId of snapshot.familiesByPartner.get(member) ?? []) {
      for (const partner of snapshot.partnersByFamily.get(familyId) ?? []) {
        persons.add(partner.personId);
      }
    }
  }
  return [...persons];
};

const groupKeyOf = (
  snapshot: TreeSnapshot,
  claim: ReturnType<typeof claimsOfPerson>[number]
): Omit<ClaimGroup, "targets"> | null => {
  if (claim.kind === "person") {
    // Only read, from a file (D-98): nothing cites the person as a whole.
    return null;
  }
  if (claim.kind !== "event") {
    return { key: claim.kind, kind: claim.kind };
  }
  const event = snapshot.events.get(claim.eventId);
  if (!event) {
    return null;
  }
  const own = event.type === "custom" ? (event.customLabel ?? "") : "";
  return { event, key: `event:${event.type}:${own}`, kind: "event" };
};

/**
 * Every statement about the persons in scope that the citation does not
 * prove yet, grouped by kind. A statement two persons share (a union, a
 * wedding) counts once.
 */
export const proveCandidates = (
  snapshot: TreeSnapshot,
  citationId: string,
  personId: string,
  scope: ProveScope
): ProveCandidates => {
  const persons = personsInScope(snapshot, personId, scope);
  const proven = new Set(
    (snapshot.citationLinksByCitation.get(citationId) ?? []).map((link) =>
      targetKey(link.targetKind, link.targetId)
    )
  );
  const seen = new Set<string>();
  const groups = new Map<string, ClaimGroup>();
  let cited = 0;
  for (const person of persons) {
    for (const claim of claimsOfPerson(snapshot, person)) {
      const group = groupKeyOf(snapshot, claim);
      const key = targetKey(claim.target.kind, claim.target.id);
      if (!group || seen.has(key)) {
        continue;
      }
      seen.add(key);
      if (proven.has(key)) {
        cited += 1;
        continue;
      }
      const entry = groups.get(group.key) ?? { ...group, targets: [] };
      groups.set(group.key, entry);
      entry.targets.push(claim.target);
    }
  }
  const fixed = FIXED_ORDER.flatMap((key) => {
    const group = groups.get(key);
    return group ? [group] : [];
  });
  const events = [...groups.values()].filter((group) => group.kind === "event");
  return { cited, groups: [...fixed, ...events], persons: persons.length };
};
