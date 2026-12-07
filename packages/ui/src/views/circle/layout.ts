import type { ParticipantRole, TreeSnapshot } from "@urahn/core";

import { personCircle } from "../person/circle";
import type { CircleOccasion } from "../person/circle";

/**
 * Who stands on which orbit around the person: the close family inside,
 * then everyone known by an entry or a tie, outside names that no person
 * stands for yet.
 */
export const ORBITS = ["family", "known", "names"] as const;
export type Orbit = (typeof ORBITS)[number];

export interface CircleMember {
  /** Unique on the drawing: a person's id, or `name:<phrase>`. */
  key: string;
  personId: string | null;
  /** The name as written, for a name without a person. */
  phrase: string | null;
  orbit: Orbit;
  role: Pick<CircleOccasion, "role" | "roleDetail"> | null;
  /** `ours`: the person in the middle had this role for them. */
  side: CircleOccasion["side"] | "family";
  /** How often the entries name them together. */
  count: number;
  x: number;
  y: number;
}

/** Half the width and half the height of an orbit, which is wider than high. */
export interface OrbitSize {
  rx: number;
  ry: number;
}

export interface CircleLayout {
  members: CircleMember[];
  /** Each orbit that has someone on it. */
  radii: Partial<Record<Orbit, OrbitSize>>;
  /** Half the width and height of the drawing; the person is at 0, 0. */
  extent: number;
  /** How far the cards reach from the person, sideways and up and down. */
  reach: { x: number; y: number };
}

/**
 * Cards are wide and low, so orbits are too: two cards side by side at
 * the top need far more room than two stacked at the sides.
 */
const ASPECT = 1.8;
/** Room two cards next to each other at the top of an orbit take. */
const ROOM_ACROSS = 220;
/** The innermost orbit keeps clear of the person in the middle. */
const FIRST_RX = 250;
/** From one orbit to the next, sideways: a card and a gap. */
const ORBIT_GAP = 240;
/** Half a member's card and a margin, so the drawing ends where they end. */
const CARD_HALF = 110;
const CARD_HALF_HEIGHT = 40;
/** Without anyone around, the drawing still holds the person. */
const ALONE = { x: 120, y: 80 };

/** Church first (top), then ties, neighbours, the rest. */
const ROLE_ORDER: readonly ParticipantRole[] = [
  "godparent",
  "witness",
  "officiant",
  "midwife",
  "informant",
  "friend",
  "neighbor",
  "other",
  "principal",
];

const roleRank = (member: Omit<CircleMember, "x" | "y">): number =>
  member.role ? ROLE_ORDER.indexOf(member.role.role) : 0;

/** Parents, siblings, partners and children, each once. */
const familyOf = (snapshot: TreeSnapshot, personId: string): string[] => {
  const family: string[] = [];
  const add = (id: string | null) => {
    if (id && id !== personId && !family.includes(id)) {
      family.push(id);
    }
  };
  for (const link of snapshot.familiesByChild.get(personId) ?? []) {
    for (const partner of snapshot.partnersByFamily.get(link.familyId) ?? []) {
      add(partner.personId);
    }
  }
  for (const familyId of snapshot.familiesByPartner.get(personId) ?? []) {
    for (const partner of snapshot.partnersByFamily.get(familyId) ?? []) {
      add(partner.personId);
    }
  }
  for (const link of snapshot.familiesByChild.get(personId) ?? []) {
    for (const child of snapshot.childrenByFamily.get(link.familyId) ?? []) {
      add(child.childId);
    }
  }
  for (const familyId of snapshot.familiesByPartner.get(personId) ?? []) {
    for (const child of snapshot.childrenByFamily.get(familyId) ?? []) {
      add(child.childId);
    }
  }
  return family;
};

/** Everyone around the person, before they are placed. */
const membersOf = (
  snapshot: TreeSnapshot,
  personId: string
): Omit<CircleMember, "x" | "y">[] => {
  const members: Omit<CircleMember, "x" | "y">[] = familyOf(
    snapshot,
    personId
  ).map((id) => ({
    count: 1,
    key: id,
    orbit: "family",
    personId: id,
    phrase: null,
    role: null,
    side: "family",
  }));
  for (const tie of snapshot.associationsByPerson.get(personId) ?? []) {
    members.push({
      count: 1,
      key: tie.associateId,
      orbit: "known",
      personId: tie.associateId,
      phrase: null,
      role: tie,
      side: "theirs",
    });
  }
  for (const tie of snapshot.associationsByAssociate.get(personId) ?? []) {
    members.push({
      count: 1,
      key: tie.personId,
      orbit: "known",
      personId: tie.personId,
      phrase: null,
      role: tie,
      side: "ours",
    });
  }
  const circle = personCircle(snapshot, personId);
  for (const entry of circle.persons) {
    members.push({
      count: entry.occasions.length,
      key: entry.personId,
      orbit: "known",
      personId: entry.personId,
      phrase: null,
      role: entry.first,
      side: entry.first.side,
    });
  }
  for (const name of circle.names) {
    members.push({
      count: name.occasions.length,
      key: `name:${name.phrase}`,
      orbit: "names",
      personId: null,
      phrase: name.phrase,
      role: name.first,
      side: name.first.side,
    });
  }
  // A person tied by hand in both directions stands there once.
  const seen = new Set<string>();
  return members.filter((member) => {
    if (seen.has(member.key)) {
      return false;
    }
    seen.add(member.key);
    return true;
  });
};

/**
 * Places the circle of a person on orbits around them. Each orbit is wide
 * enough for its members; on it they stand in the order of their roles,
 * starting at the top, so godparents and witnesses gather there.
 */
export const circleLayout = (
  snapshot: TreeSnapshot,
  personId: string
): CircleLayout => {
  const members = membersOf(snapshot, personId);
  const radii: Partial<Record<Orbit, OrbitSize>> = {};
  const placed: CircleMember[] = [];
  let rx = FIRST_RX - ORBIT_GAP;
  for (const orbit of ORBITS) {
    const on = members
      .filter((member) => member.orbit === orbit)
      .toSorted((left, right) => roleRank(left) - roleRank(right));
    if (on.length === 0) {
      continue;
    }
    // At the top a step of the angle moves a card by rx times the step.
    rx = Math.max(rx + ORBIT_GAP, (on.length * ROOM_ACROSS) / (2 * Math.PI));
    const ry = rx / ASPECT;
    radii[orbit] = { rx, ry };
    // Family from the top left round, so parents stand above; the others
    // from the top, so the first role is where the eye starts.
    const start = orbit === "family" ? -Math.PI * 0.75 : -Math.PI / 2;
    for (const [index, member] of on.entries()) {
      const angle = start + (2 * Math.PI * index) / on.length;
      placed.push({
        ...member,
        x: Math.cos(angle) * rx,
        y: Math.sin(angle) * ry,
      });
    }
  }
  const outer = Math.max(rx, 0);
  const reach =
    outer > 0
      ? { x: outer + CARD_HALF, y: outer / ASPECT + CARD_HALF_HEIGHT }
      : ALONE;
  return { extent: reach.x, members: placed, radii, reach };
};
