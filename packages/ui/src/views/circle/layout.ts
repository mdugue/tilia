import type { TreeSnapshot } from "@urahn/core";

import { isWedding } from "../../lib/roles";
import { familyOf, personCircle, ROLE_ORDER } from "../person/circle";
import type { CircleOccasion, Kin } from "../person/circle";
import type { CircleSlot } from "./edit";

/**
 * Who stands on which orbit around the person: the close family inside,
 * then everyone known by an entry or a tie, outside names that no person
 * stands for yet.
 */
export const ORBITS = ["family", "known", "names"] as const;
export type Orbit = (typeof ORBITS)[number];

/** How a member of the close family is related to the person. */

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
  /** What a member of the close family is to the person. */
  kin: Kin | null;
  /** Witnesses of a wedding are "Trauzeugen". */
  wedding: boolean;
  /** The entries that name them together, earliest first; none for family and ties. */
  occasions: readonly CircleOccasion[];
  /** While the tree is edited: an empty place, nobody yet. */
  slot?: CircleSlot;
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
  /**
   * Each orbit that has someone on it; the Umfeld is always there, empty
   * when nobody stands on it, so its shape shows what could be.
   */
  radii: Partial<Record<Orbit, OrbitSize>>;
  /** Half the width and height of the drawing; the person is at 0, 0. */
  extent: number;
  /** How far the cards reach from the person, sideways and up and down. */
  reach: { x: number; y: number };
  /** The same sideways, for the cards alone and not the rings. */
  widest: number;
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
/** Half the width of an orbit's name. */
const LABEL_HALF = 80;

type Unplaced = Omit<CircleMember, "x" | "y">;

/** An empty place stands with the role it adds someone in. */
const roleRank = (member: Unplaced): number => {
  const role = member.slot?.kind ?? member.role?.role;
  return role ? ROLE_ORDER.indexOf(role) : 0;
};

/** The entry a member stands at, so the witnesses of one wedding gather. */
const eventOf = (member: Unplaced): string =>
  member.slot?.eventId ?? member.occasions[0]?.event.id ?? "";

/**
 * The order on an orbit: by role, the people of one entry together, and
 * the empty place of the edit mode right after those it would add to
 * ("Trauzeugen" beside the witness who is there), not at the ring's end.
 */
const byRole = (left: Unplaced, right: Unplaced): number =>
  roleRank(left) - roleRank(right) ||
  eventOf(left).localeCompare(eventOf(right)) ||
  Number(left.slot !== undefined) - Number(right.slot !== undefined);

/** Everyone around the person, before they are placed. */
const membersOf = (
  snapshot: TreeSnapshot,
  personId: string
): Omit<CircleMember, "x" | "y">[] => {
  const members: Omit<CircleMember, "x" | "y">[] = familyOf(
    snapshot,
    personId
  ).map(({ id, kin }) => ({
    occasions: [],
    key: id,
    kin,
    orbit: "family",
    personId: id,
    phrase: null,
    role: null,
    side: "family",
    wedding: false,
  }));
  for (const tie of snapshot.associationsByPerson.get(personId) ?? []) {
    members.push({
      occasions: [],
      key: tie.associateId,
      orbit: "known",
      personId: tie.associateId,
      phrase: null,
      kin: null,
      role: tie,
      side: "theirs",
      wedding: false,
    });
  }
  for (const tie of snapshot.associationsByAssociate.get(personId) ?? []) {
    members.push({
      occasions: [],
      key: tie.personId,
      orbit: "known",
      personId: tie.personId,
      phrase: null,
      kin: null,
      role: tie,
      side: "ours",
      wedding: false,
    });
  }
  const circle = personCircle(snapshot, personId);
  for (const entry of circle.persons) {
    members.push({
      occasions: entry.occasions,
      key: entry.personId,
      orbit: "known",
      personId: entry.personId,
      phrase: null,
      kin: null,
      role: entry.first,
      side: entry.first.side,
      wedding: isWedding(entry.first.event.type),
    });
  }
  for (const name of circle.names) {
    members.push({
      occasions: name.occasions,
      key: `name:${name.phrase}`,
      orbit: "names",
      personId: null,
      phrase: name.phrase,
      kin: null,
      role: name.first,
      side: name.first.side,
      wedding: isWedding(name.first.event.type),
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
/** Room across the bottom of an orbit for its name, cards kept clear. */
const LABEL_ROOM = 2 * (LABEL_HALF + CARD_HALF);
const TURN = 2 * Math.PI;

export const circleLayout = (
  snapshot: TreeSnapshot,
  personId: string,
  slots: readonly CircleSlot[] = []
): CircleLayout => {
  const members = [
    ...membersOf(snapshot, personId),
    ...slots.map((slot): Omit<CircleMember, "x" | "y"> => ({
      key: slot.key,
      kin: null,
      occasions: [],
      orbit: "known",
      personId: null,
      phrase: null,
      role: null,
      side: "family",
      slot,
      wedding: false,
    })),
  ];
  const radii: Partial<Record<Orbit, OrbitSize>> = {};
  const placed: CircleMember[] = [];
  let rx = FIRST_RX - ORBIT_GAP;
  for (const orbit of ORBITS) {
    const on = members
      .filter((member) => member.orbit === orbit)
      .toSorted(byRole);
    // The Umfeld is drawn even when empty: its shape is the hint.
    if (on.length === 0 && orbit !== "known") {
      continue;
    }
    // At the top a step of the angle moves a card by rx times the step;
    // the bottom keeps room for the orbit's name.
    rx = Math.max(
      rx + ORBIT_GAP,
      (on.length * ROOM_ACROSS + LABEL_ROOM) / (2 * Math.PI)
    );
    const ry = rx / ASPECT;
    radii[orbit] = { rx, ry };
    // Family from the top left round, so parents stand above; the others
    // from the top, so the first role is where the eye starts.
    const start = orbit === "family" ? -Math.PI * 0.75 : -Math.PI / 2;
    const gap = LABEL_ROOM / rx;
    const step = (2 * Math.PI - gap) / Math.max(1, on.length);
    // How far round from the start the name at the bottom stands.
    const label = (((Math.PI / 2 - start) % TURN) + TURN) % TURN;
    for (const [index, member] of on.entries()) {
      const round = index * step;
      const angle = start + (round > label - gap / 2 ? round + gap : round);
      placed.push({
        ...member,
        x: Math.cos(angle) * rx,
        y: Math.sin(angle) * ry,
      });
    }
  }
  // The outermost orbit, with the cards on it, is where the drawing ends.
  const reach = { x: rx + CARD_HALF, y: rx / ASPECT + CARD_HALF_HEIGHT };
  const widest = Math.max(0, ...placed.map(({ x }) => Math.abs(x))) + CARD_HALF;
  return { extent: reach.x, members: placed, radii, reach, widest };
};
