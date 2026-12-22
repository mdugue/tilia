import { childrenOf, parentsOf, partnersOf } from "@urahn/core";
import type { FamilyPartner, TreeSnapshot } from "@urahn/core";

import { degreesFrom } from "./cut";

/**
 * Whose relatives come onto a poster. Seen from the person it is about,
 * a tree is their blood relatives, always shown, and the families that
 * married in: each of those hangs on the partner it came with, and can be
 * shown whole, down to the partner, or not at all. The data stays as it
 * is; what is left out here is left out of the picture only.
 */

/**
 * How much of a partner's family is shown: without an entry all of it,
 * the partner with their children alone, or not even them.
 */
export type FamilyLevel = "partner" | "none";

/** Which way a poster stops at a person: at their parents or their children. */
export type BranchWay = "up" | "down";

export interface LeftBranch {
  personId: string;
  way: BranchWay;
}

/** What the poster of one person leaves out, as the user chose it. */
export interface LeftOut {
  /** By the partner a family came with. */
  families: Readonly<Record<string, FamilyLevel>>;
  /** Persons past whom nothing more is shown. */
  branches: readonly LeftBranch[];
  /** Persons with no tie to the one the poster is about. */
  apart: boolean;
}

export const NOTHING_LEFT_OUT: LeftOut = {
  apart: false,
  branches: [],
  families: {},
};

export const leavesOut = ({ apart, branches, families }: LeftOut): boolean =>
  apart || branches.length > 0 || Object.keys(families).length > 0;

/** A family that married in. */
export interface MarriedFamily {
  /** Who it came with: the partners of blood relatives, most often one. */
  partners: readonly string[];
  /** The relatives of those partners: parents, siblings, children of their own. */
  others: readonly string[];
  /** Partners of the person themselves among `partners`. */
  own: readonly string[];
  /** The children the person has with those partners. */
  shared: readonly string[];
  /**
   * Who stays with a partner of the person whose family goes: that
   * partner's children from other unions, who descends from them, and
   * their other parents and partners.
   */
  line: readonly string[];
  /**
   * The family it married into; `null` for the one of the person. A
   * partner's earlier partner brings a family as well, and it can stay
   * away while the partner's own stays.
   */
  behind: MarriedFamily | null;
  /** How many come with the partners: `others` and the families behind them. */
  brought: number;
}

export interface Families {
  blood: ReadonlySet<string>;
  /**
   * The person's own partners in their order, then the families that hang
   * on theirs, then the others, the largest first.
   */
  married: readonly MarriedFamily[];
  /** Persons no tie leads to. */
  apart: readonly string[];
  /** Everyone a tie leads to. */
  tied: ReadonlySet<string>;
}

const NO_FAMILIES: Families = {
  apart: [],
  blood: new Set(),
  married: [],
  tied: new Set(),
};

/**
 * Parents, partners, children and siblings: everyone one family away.
 *
 * @yields {string} the id of each, some more than once
 */
const neighboursOf = function* neighboursOf(
  snapshot: TreeSnapshot,
  personId: string
): Generator<string> {
  const families = [
    ...(snapshot.familiesByPartner.get(personId) ?? []),
    ...(snapshot.familiesByChild.get(personId) ?? []).map(
      (link) => link.familyId
    ),
  ];
  for (const familyId of families) {
    for (const partner of snapshot.partnersByFamily.get(familyId) ?? []) {
      yield partner.personId;
    }
    for (const child of snapshot.childrenByFamily.get(familyId) ?? []) {
      yield child.childId;
    }
  }
};

/** Whether the person is or had a child with a blood relative. */
const marriedIn = (
  snapshot: TreeSnapshot,
  blood: ReadonlySet<string>,
  personId: string
): boolean =>
  partnersOf(snapshot, personId).some(
    ({ partnerId }) => partnerId !== null && blood.has(partnerId)
  );

/** The person's partners in the order of their unions, with their children. */
const ownUnions = (
  snapshot: TreeSnapshot,
  rootId: string
): Map<string, string[]> => {
  const unions = new Map<string, string[]>();
  for (const familyId of snapshot.familiesByPartner.get(rootId) ?? []) {
    for (const { personId } of snapshot.partnersByFamily.get(familyId) ?? []) {
      if (personId !== rootId) {
        const children = unions.get(personId) ?? [];
        for (const child of snapshot.childrenByFamily.get(familyId) ?? []) {
          children.push(child.childId);
        }
        unions.set(personId, children);
      }
    }
  }
  return unions;
};

/** Everyone `start` is tied to without a step over someone in `past`. */
const floodFrom = (
  snapshot: TreeSnapshot,
  start: string,
  past: ReadonlySet<string>
): Set<string> => {
  const found = new Set([start]);
  // A set also hands out what is added while it is walked.
  for (const id of found) {
    for (const next of neighboursOf(snapshot, id)) {
      if (!past.has(next) && snapshot.persons.has(next)) {
        found.add(next);
      }
    }
  }
  return found;
};

/**
 * Everyone who descends from `personId`, with the other parents and with
 * whom they are or were together. A partner `personId` has no children
 * with is not among them.
 */
const lineFrom = (snapshot: TreeSnapshot, personId: string): Set<string> => {
  const line = new Set<string>();
  const descent = new Set([personId]);
  // A set also hands out what is added while it is walked.
  for (const id of descent) {
    for (const familyId of snapshot.familiesByPartner.get(id) ?? []) {
      const children = snapshot.childrenByFamily.get(familyId) ?? [];
      if (id === personId && children.length === 0) {
        continue;
      }
      for (const { childId } of children) {
        descent.add(childId);
        line.add(childId);
      }
      for (const partner of snapshot.partnersByFamily.get(familyId) ?? []) {
        line.add(partner.personId);
      }
    }
  }
  return line;
};

/** The blood relatives of several persons at once, themselves included. */
const bloodOf = (
  snapshot: TreeSnapshot,
  personIds: readonly string[]
): Set<string> => {
  const blood = new Set(personIds);
  // A set also hands out what is added while it is walked: first everyone
  // before them, then whoever descends from any of those.
  for (const id of blood) {
    for (const { parentId } of parentsOf(snapshot, id)) {
      blood.add(parentId);
    }
  }
  for (const id of blood) {
    for (const { childId } of childrenOf(snapshot, id)) {
      blood.add(childId);
    }
  }
  return blood;
};

/** A group of persons tied to each other, past `known`, and their doors. */
interface Group {
  members: readonly string[];
  /** Who of them is or was with someone in `known`. */
  partners: readonly string[];
}

const groupsPast = (
  snapshot: TreeSnapshot,
  among: Iterable<string>,
  known: ReadonlySet<string>
): Group[] => {
  const seen = new Set<string>();
  const groups: Group[] = [];
  for (const start of among) {
    if (known.has(start) || seen.has(start)) {
      continue;
    }
    const members = [...floodFrom(snapshot, start, known)];
    for (const id of members) {
      seen.add(id);
    }
    const partners = members.filter((id) => marriedIn(snapshot, known, id));
    groups.push({ members, partners });
  }
  return groups;
};

/**
 * The families in a group: the relatives of those who married in, and
 * behind them, each as a family of its own, whoever married into theirs.
 */
const familiesIn = (
  snapshot: TreeSnapshot,
  group: Group,
  blood: ReadonlySet<string>,
  unions: ReadonlyMap<string, readonly string[]>
): MarriedFamily[] => {
  const order = [...unions.keys()];
  const found: MarriedFamily[] = [];
  // Whoever has a place already; no two groups have a tie to each other.
  const kin = new Set(blood);
  const open: { behind: MarriedFamily | null; group: Group }[] = [
    { behind: null, group },
  ];
  // A list also hands out what is added while it is walked.
  for (const { behind, group: next } of open) {
    const doors = new Set(next.partners);
    const own = behind === null ? order.filter((id) => doors.has(id)) : [];
    const partners = [
      ...own,
      ...next.partners.filter((id) => !own.includes(id)),
    ];
    const line = new Set(own.flatMap((id) => [...lineFrom(snapshot, id)]));
    for (const id of bloodOf(snapshot, partners)) {
      kin.add(id);
    }
    const others = next.members.filter((id) => kin.has(id) && !doors.has(id));
    const behindIt: Group[] = [];
    for (const further of groupsPast(snapshot, next.members, kin)) {
      if (further.partners.length > 0) {
        behindIt.push(further);
      } else {
        // Tied without a partner, like a brother or sister whose parents
        // are not in the tree: they belong to this family.
        others.push(...further.members);
      }
    }
    const family: MarriedFamily = {
      behind,
      brought: 0,
      line: [...line].filter((id) => !(blood.has(id) || own.includes(id))),
      others,
      own,
      partners,
      shared: own.flatMap((id) => unions.get(id) ?? []),
    };
    found.push(family);
    for (const further of behindIt) {
      open.push({ behind: family, group: further });
    }
  }
  // Whoever hangs on a family stands behind it in the list.
  for (const family of found.toReversed()) {
    family.brought += family.others.length;
    if (family.behind) {
      family.behind.brought += family.partners.length + family.brought;
    }
  }
  return found;
};

/** Everyone tied to `rootId`, past no one in `away` and no cut branch. */
const tiedTo = (
  snapshot: TreeSnapshot,
  rootId: string,
  away: ReadonlySet<string>,
  branches: readonly LeftBranch[]
): Set<string> => {
  const up = new Set<string>();
  const down = new Set<string>();
  for (const { personId, way } of branches) {
    if (way === "up") {
      up.add(personId);
    } else {
      for (const id of snapshot.familiesByPartner.get(personId) ?? []) {
        down.add(id);
      }
    }
  }
  const tied = new Set([rootId]);
  const reach = (id: string) => {
    if (!away.has(id) && snapshot.persons.has(id)) {
      tied.add(id);
    }
  };
  const reachPartners = (familyId: string) => {
    for (const partner of snapshot.partnersByFamily.get(familyId) ?? []) {
      reach(partner.personId);
    }
  };
  const reachChildren = (familyId: string) => {
    for (const child of down.has(familyId)
      ? []
      : (snapshot.childrenByFamily.get(familyId) ?? [])) {
      if (!up.has(child.childId)) {
        reach(child.childId);
      }
    }
  };
  for (const id of tied) {
    for (const familyId of snapshot.familiesByPartner.get(id) ?? []) {
      reachPartners(familyId);
      reachChildren(familyId);
    }
    if (up.has(id)) {
      continue;
    }
    for (const { familyId } of snapshot.familiesByChild.get(id) ?? []) {
      if (!down.has(familyId)) {
        reachPartners(familyId);
        reachChildren(familyId);
      }
    }
  }
  return tied;
};

/** The families that married into the one of `rootId`. */
export const familiesAround = (
  snapshot: TreeSnapshot,
  rootId: string
): Families => {
  if (!snapshot.persons.has(rootId)) {
    return NO_FAMILIES;
  }
  const blood = new Set(degreesFrom(snapshot, rootId).keys());
  const unions = ownUnions(snapshot, rootId);
  const order = [...unions.keys()];
  const ranked: { family: MarriedFamily; rank: number }[] = [];
  const apart: string[] = [];
  for (const group of groupsPast(snapshot, snapshot.persons.keys(), blood)) {
    if (group.partners.length === 0) {
      // Without a partner there is no tie, but for a brother or sister of
      // a blood relative whose parents are not in the tree: they stay.
      const isTied = group.members.some((id) =>
        [...neighboursOf(snapshot, id)].some((near) => blood.has(near))
      );
      if (!isTied) {
        apart.push(...group.members);
      }
      continue;
    }
    const families = familiesIn(snapshot, group, blood, unions);
    const nearOwn = families.some((family) => family.own.length > 0);
    for (const family of families) {
      const [first] = family.own;
      const further = order.length + (nearOwn ? 0 : 1);
      ranked.push({
        family,
        rank: first === undefined ? further : order.indexOf(first),
      });
    }
  }
  return {
    apart,
    blood,
    tied: tiedTo(snapshot, rootId, new Set(), []),
    married: ranked
      .toSorted(
        (a, b) => a.rank - b.rank || b.family.brought - a.family.brought
      )
      .map(({ family }) => family),
  };
};

/** The level a family is shown at; `null` for all of it. */
export const levelOf = (
  family: MarriedFamily,
  left: LeftOut
): FamilyLevel | null => {
  for (const id of family.partners) {
    const level = left.families[id];
    if (level) {
      // Only a partner of the person themselves can stay away as well.
      return family.own.length > 0 ? level : "partner";
    }
  }
  return null;
};

/** The families that hang on this one, on those behind it and so on. */
export const familiesBehind = (
  { married }: Families,
  family: MarriedFamily
): MarriedFamily[] => {
  const found = new Set([family]);
  // A set also hands out what is added while it is walked.
  for (const before of found) {
    for (const next of married) {
      if (next.behind === before) {
        found.add(next);
      }
    }
  }
  return married.filter((next) => next !== family && found.has(next));
};

/** Whether the family it hangs on is on the poster, so it can be there too. */
export const canStand = (family: MarriedFamily, left: LeftOut): boolean => {
  for (let { behind } = family; behind; { behind } = behind) {
    if (levelOf(behind, left)) {
      return false;
    }
  }
  return true;
};

/** `left` with a family shown at another level. */
export const withLevel = (
  left: LeftOut,
  family: MarriedFamily,
  level: FamilyLevel | null
): LeftOut => {
  const partners = new Set(family.partners);
  const families = Object.fromEntries(
    Object.entries(left.families).filter(([id]) => !partners.has(id))
  );
  const [first] = family.partners;
  if (level && first !== undefined) {
    families[first] = level;
  }
  return { ...left, families };
};

/** `left` with a branch left out as well, or back again. */
export const withBranch = (
  left: LeftOut,
  { personId, way }: LeftBranch,
  gone: boolean
): LeftOut => {
  const branches = left.branches.filter(
    (branch) => !(branch.personId === personId && branch.way === way)
  );
  return {
    ...left,
    branches: gone ? [...branches, { personId, way }] : branches,
  };
};

/**
 * Everyone who stays away by what was chosen, with whoever would be left
 * without a tie to the person by it: nobody stands loose on a poster
 * because of a choice made for someone else.
 */
export const goneBy = (
  snapshot: TreeSnapshot,
  rootId: string,
  families: Families,
  left: LeftOut
): ReadonlySet<string> => {
  const gone = new Set<string>();
  const staying: string[] = [];
  const away: string[] = [];
  if (!(leavesOut(left) && snapshot.persons.has(rootId))) {
    return gone;
  }
  for (const family of families.married) {
    if (!canStand(family, left)) {
      for (const id of [...family.partners, ...family.others]) {
        gone.add(id);
      }
      continue;
    }
    const level = levelOf(family, left);
    if (!level) {
      continue;
    }
    for (const id of family.others) {
      gone.add(id);
    }
    if (level === "none") {
      away.push(...family.own, ...family.shared);
    } else {
      staying.push(...family.line);
    }
  }
  for (const id of staying) {
    gone.delete(id);
  }
  for (const id of away) {
    gone.add(id);
  }
  const after = tiedTo(snapshot, rootId, gone, left.branches);
  for (const id of families.tied) {
    if (!after.has(id)) {
      gone.add(id);
    }
  }
  if (left.apart) {
    for (const id of families.apart) {
      gone.add(id);
    }
  }
  return gone;
};

/** A tree without some of its persons and every link to them. */
export const withoutPersons = (
  snapshot: TreeSnapshot,
  gone: ReadonlySet<string>
): TreeSnapshot => {
  if (gone.size === 0) {
    return snapshot;
  }
  const persons = new Map(
    [...snapshot.persons].filter(([id]) => !gone.has(id))
  );
  const partnersByFamily = new Map<string, readonly FamilyPartner[]>();
  const childrenByFamily = new Map(snapshot.childrenByFamily);
  /** Families with no partner left, though they had one. */
  const bare = new Set<string>();
  /** Families that no longer join anyone. */
  const over = new Set<string>();
  for (const [familyId, partners] of snapshot.partnersByFamily) {
    const kept = partners.filter((partner) => !gone.has(partner.personId));
    partnersByFamily.set(familyId, kept);
    if (kept.length === 0 && partners.length > 0) {
      bare.add(familyId);
    }
  }
  for (const [familyId, children] of snapshot.childrenByFamily) {
    childrenByFamily.set(
      familyId,
      bare.has(familyId)
        ? []
        : children.filter((child) => !gone.has(child.childId))
    );
  }
  for (const [familyId, partners] of partnersByFamily) {
    const lost =
      partners.length < (snapshot.partnersByFamily.get(familyId) ?? []).length;
    const children = childrenByFamily.get(familyId) ?? [];
    if (lost && partners.length < 2 && children.length === 0) {
      over.add(familyId);
    }
  }
  const familiesByChild = new Map(
    [...snapshot.familiesByChild]
      .filter(([id]) => !gone.has(id))
      .map(([id, links]) => [
        id,
        links.filter((link) => !bare.has(link.familyId)),
      ])
  );
  const familiesByPartner = new Map(
    [...snapshot.familiesByPartner]
      .filter(([id]) => !gone.has(id))
      .map(([id, families]) => [
        id,
        families.filter((familyId) => !over.has(familyId)),
      ])
  );
  return {
    ...snapshot,
    childrenByFamily,
    familiesByChild,
    familiesByPartner,
    partnersByFamily,
    persons,
  };
};
