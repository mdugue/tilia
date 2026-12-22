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
 * the partner alone, or not even them, with the children they share.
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
  /** Everyone else in it: their parents, siblings, children of their own. */
  others: readonly string[];
  /** Partners of the person themselves among `partners`. */
  own: readonly string[];
  /** The children the person has with those partners. */
  shared: readonly string[];
}

export interface Families {
  blood: ReadonlySet<string>;
  /** The person's own partners in their order, then the largest first. */
  married: readonly MarriedFamily[];
  /** Persons no tie leads to. */
  apart: readonly string[];
}

const NO_FAMILIES: Families = { apart: [], blood: new Set(), married: [] };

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
  (snapshot.familiesByPartner.get(personId) ?? []).some((familyId) =>
    (snapshot.partnersByFamily.get(familyId) ?? []).some((partner) =>
      blood.has(partner.personId)
    )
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
  const seen = new Set<string>();
  const married: MarriedFamily[] = [];
  const apart: string[] = [];
  for (const start of snapshot.persons.keys()) {
    if (blood.has(start) || seen.has(start)) {
      continue;
    }
    const members = [...floodFrom(snapshot, start, blood)];
    for (const id of members) {
      seen.add(id);
    }
    const partners = members.filter((id) => marriedIn(snapshot, blood, id));
    if (partners.length === 0) {
      // A child of a blood relative's partner alone is reached through
      // that partner, so a group without one has no tie at all.
      apart.push(...members);
      continue;
    }
    const doors = new Set(partners);
    const own = order.filter((id) => doors.has(id));
    married.push({
      others: members.filter((id) => !doors.has(id)),
      own,
      partners: [...own, ...partners.filter((id) => !unions.has(id))],
      shared: own.flatMap((id) => unions.get(id) ?? []),
    });
  }
  const rank = (family: MarriedFamily): number => {
    const [first] = family.own;
    return first === undefined ? order.length : order.indexOf(first);
  };
  return {
    apart,
    blood,
    married: married.toSorted(
      (a, b) => rank(a) - rank(b) || b.others.length - a.others.length
    ),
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

const isBranch = (branch: LeftBranch, personId: string, way: BranchWay) =>
  branch.personId === personId && branch.way === way;

/** `left` with a branch left out as well, or back again. */
export const withBranch = (
  left: LeftOut,
  { personId, way }: LeftBranch,
  gone: boolean
): LeftOut => {
  const branches = left.branches.filter(
    (branch) => !isBranch(branch, personId, way)
  );
  return {
    ...left,
    branches: gone ? [...branches, { personId, way }] : branches,
  };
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
  const partnersOf = (familyId: string) => {
    for (const partner of snapshot.partnersByFamily.get(familyId) ?? []) {
      reach(partner.personId);
    }
  };
  const childrenOf = (familyId: string) => {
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
      partnersOf(familyId);
      childrenOf(familyId);
    }
    if (up.has(id)) {
      continue;
    }
    for (const { familyId } of snapshot.familiesByChild.get(id) ?? []) {
      if (!down.has(familyId)) {
        partnersOf(familyId);
        childrenOf(familyId);
      }
    }
  }
  return tied;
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
  if (!(leavesOut(left) && snapshot.persons.has(rootId))) {
    return gone;
  }
  for (const family of families.married) {
    const level = levelOf(family, left);
    if (!level) {
      continue;
    }
    for (const id of family.others) {
      gone.add(id);
    }
    if (level === "none") {
      for (const id of [...family.own, ...family.shared]) {
        gone.add(id);
      }
    }
  }
  const before = tiedTo(snapshot, rootId, new Set(), []);
  const after = tiedTo(snapshot, rootId, gone, left.branches);
  for (const id of before) {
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
