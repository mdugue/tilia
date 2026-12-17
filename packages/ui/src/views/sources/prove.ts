import { ancestorsOf, descendantsOf, targetKey } from "@urahn/core";
import type { LifeEvent, TreeSnapshot } from "@urahn/core";

import type { Target } from "../../components/panels/target-label";
import { claimsOfPerson } from "../person/claims";

/** Whose statements a citation is to prove: one person, or their line. */
export const PROVE_SCOPES = ["person", "descendants", "ancestors"] as const;
export type ProveScope = (typeof PROVE_SCOPES)[number];

/** One statement to cite, with whose it is, so it can be left out alone. */
export interface ProveItem {
  /** The statement as a target key, unique within the candidates. */
  key: string;
  target: Target;
  /** The person in scope the statement was found at. */
  personId: string;
  /** A union's other partner. */
  partnerId?: string | null;
  /** The event, for an event's date. */
  event?: LifeEvent;
}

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
  items: ProveItem[];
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

interface Scope {
  persons: string[];
  /**
   * Partners who married into the line, with the unions that tie them to
   * it. Only their own life and those unions are cited for them: not their
   * parents and not a union with someone outside the line, which a family
   * chart of the line does not show.
   */
  joined: Map<string, Set<string>>;
}

const scopeOf = (
  snapshot: TreeSnapshot,
  personId: string,
  scope: ProveScope
): Scope => {
  const joined = new Map<string, Set<string>>();
  if (scope === "person") {
    return { joined, persons: [personId] };
  }
  if (scope === "ancestors") {
    return {
      joined,
      persons: [personId, ...ancestorsOf(snapshot, personId).keys()],
    };
  }
  const line = new Set([personId, ...descendantsOf(snapshot, personId).keys()]);
  for (const member of line) {
    for (const familyId of snapshot.familiesByPartner.get(member) ?? []) {
      for (const { personId: partner } of snapshot.partnersByFamily.get(
        familyId
      ) ?? []) {
        if (!line.has(partner)) {
          const unions = joined.get(partner) ?? new Set();
          unions.add(familyId);
          joined.set(partner, unions);
        }
      }
    }
  }
  return { joined, persons: [...line, ...joined.keys()] };
};

/**
 * The persons a scope takes in. The line below a person brings the
 * partners of its members along, because a family chart names them too.
 */
export const personsInScope = (
  snapshot: TreeSnapshot,
  personId: string,
  scope: ProveScope
): string[] => scopeOf(snapshot, personId, scope).persons;

/** Whether a statement of a partner who married in belongs to the line. */
const ofTheLine = (
  claim: ReturnType<typeof claimsOfPerson>[number],
  snapshot: TreeSnapshot,
  unions: ReadonlySet<string>
): boolean => {
  if (claim.kind === "parents") {
    return false;
  }
  if (claim.kind === "union") {
    return unions.has(claim.target.id);
  }
  if (claim.kind === "event") {
    const familyId = snapshot.events.get(claim.eventId)?.familyId;
    return !familyId || unions.has(familyId);
  }
  return true;
};

const groupKeyOf = (
  snapshot: TreeSnapshot,
  claim: ReturnType<typeof claimsOfPerson>[number]
): Omit<ClaimGroup, "items"> | null => {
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
 * wedding) counts once. Of a partner who married into a line, only their
 * own life and their union with the line are offered.
 */
export const proveCandidates = (
  snapshot: TreeSnapshot,
  citationId: string,
  personId: string,
  scope: ProveScope
): ProveCandidates => {
  const { persons, joined } = scopeOf(snapshot, personId, scope);
  const proven = new Set(
    (snapshot.citationLinksByCitation.get(citationId) ?? []).map((link) =>
      targetKey(link.targetKind, link.targetId)
    )
  );
  const seen = new Set<string>();
  const groups = new Map<string, ClaimGroup>();
  let cited = 0;
  for (const person of persons) {
    const unions = joined.get(person);
    for (const claim of claimsOfPerson(snapshot, person)) {
      const group = groupKeyOf(snapshot, claim);
      const key = targetKey(claim.target.kind, claim.target.id);
      if (
        !group ||
        seen.has(key) ||
        (unions && !ofTheLine(claim, snapshot, unions))
      ) {
        continue;
      }
      seen.add(key);
      if (proven.has(key)) {
        cited += 1;
        continue;
      }
      const entry = groups.get(group.key) ?? { ...group, items: [] };
      groups.set(group.key, entry);
      entry.items.push({
        event:
          claim.kind === "event"
            ? snapshot.events.get(claim.eventId)
            : undefined,
        key,
        partnerId: claim.kind === "union" ? claim.partnerId : undefined,
        personId: person,
        target: claim.target,
      });
    }
  }
  const fixed = FIXED_ORDER.flatMap((key) => {
    const group = groups.get(key);
    return group ? [group] : [];
  });
  const events = [...groups.values()].filter((group) => group.kind === "event");
  return { cited, groups: [...fixed, ...events], persons: persons.length };
};
