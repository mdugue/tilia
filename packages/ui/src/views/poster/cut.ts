import { ancestorsOf, descendantsOf } from "@urahn/core";
import type { FamilyChild, TreeSnapshot } from "@urahn/core";

import type { PosterKind } from "./layout";

/**
 * Branches cut off a poster of one person, to make an uneven tree even:
 * past a cut person the drawing stops, away from the person in the middle
 * (an ancestor loses their parents, anyone else their children). The data
 * stays as it is; the poster names how many it leaves out ("+12").
 */
export interface CutTree {
  snapshot: TreeSnapshot;
  /** Who was cut, and how many persons stand behind them. */
  hidden: ReadonlyMap<string, number>;
}

const without = (
  list: readonly FamilyChild[] | undefined,
  drop: (child: FamilyChild) => boolean
): FamilyChild[] => (list ?? []).filter((child) => !drop(child));

export const cutTree = (
  snapshot: TreeSnapshot,
  rootId: string,
  cut: readonly string[]
): CutTree => {
  const hidden = new Map<string, number>();
  if (cut.length === 0) {
    return { hidden, snapshot };
  }
  const ancestors = ancestorsOf(snapshot, rootId);
  const familiesByChild = new Map(snapshot.familiesByChild);
  const childrenByFamily = new Map(snapshot.childrenByFamily);
  for (const id of cut) {
    if (id === rootId || !snapshot.persons.has(id)) {
      continue;
    }
    if (ancestors.has(id)) {
      const behind = ancestorsOf(snapshot, id).size;
      for (const link of familiesByChild.get(id) ?? []) {
        childrenByFamily.set(
          link.familyId,
          without(childrenByFamily.get(link.familyId), (c) => c.childId === id)
        );
      }
      familiesByChild.delete(id);
      if (behind > 0) {
        hidden.set(id, behind);
      }
      continue;
    }
    const behind = descendantsOf(snapshot, id).size;
    for (const familyId of snapshot.familiesByPartner.get(id) ?? []) {
      for (const child of childrenByFamily.get(familyId) ?? []) {
        familiesByChild.set(
          child.childId,
          without(
            familiesByChild.get(child.childId),
            (c) => c.familyId === familyId
          )
        );
      }
      childrenByFamily.delete(familyId);
    }
    if (behind > 0) {
      hidden.set(id, behind);
    }
  }
  return {
    hidden,
    snapshot: { ...snapshot, childrenByFamily, familiesByChild },
  };
};

/**
 * How closely each blood relative is related to `rootId`, counted as
 * German law and most of Europe count it (§ 1589 BGB): one step for every
 * birth between them, so a parent is 1, a sibling 2, a cousin 4.
 */
export const degreesFrom = (
  snapshot: TreeSnapshot,
  rootId: string
): Map<string, number> => {
  const degrees = new Map([[rootId, 0]]);
  let ring = [rootId];
  while (ring.length > 0) {
    const next: string[] = [];
    const reach = (id: string, degree: number) => {
      if (!degrees.has(id)) {
        degrees.set(id, degree);
        next.push(id);
      }
    };
    for (const id of ring) {
      const degree = (degrees.get(id) ?? 0) + 1;
      for (const link of snapshot.familiesByChild.get(id) ?? []) {
        for (const parent of snapshot.partnersByFamily.get(link.familyId) ??
          []) {
          reach(parent.personId, degree);
        }
      }
      for (const familyId of snapshot.familiesByPartner.get(id) ?? []) {
        for (const child of snapshot.childrenByFamily.get(familyId) ?? []) {
          reach(child.childId, degree);
        }
      }
    }
    ring = next;
  }
  return degrees;
};

/** From here on a family does not fit one sheet legibly, whatever the kind. */
export const LARGE_FAMILY = 300;
/** As many relatives as a first poster shows with names one can still read. */
const COMFORTABLE = 250;
/** A first poster never starts closer than uncles, aunts, nieces and nephews. */
const NEAREST_START = 3;
const FARTHEST_START = 6;

/**
 * How far a first poster of everyone reaches from `rootId` in a large
 * family: as far as the relatives stay a number one sheet can carry, so
 * the first thing seen is a poster and not a cloud of dots. `null` where
 * the family is small: then everyone is the poster.
 */
export const comfortableReach = (
  snapshot: TreeSnapshot,
  rootId: string
): number | null => {
  if (snapshot.persons.size < LARGE_FAMILY || !snapshot.persons.has(rootId)) {
    return null;
  }
  const degrees = [...degreesFrom(snapshot, rootId).values()];
  const within = (most: number) =>
    degrees.filter((degree) => degree <= most).length;
  let reach = NEAREST_START;
  while (reach < FARTHEST_START && within(reach + 1) <= COMFORTABLE) {
    reach += 1;
  }
  return reach;
};

/**
 * The reach a poster of `kind` begins with: only stems draw everyone, so
 * only they begin within one. The page and the small poster of the start
 * both ask here, so the one shows how the other begins.
 */
export const firstReach = (
  snapshot: TreeSnapshot,
  kind: PosterKind,
  rootId: string
): number | null =>
  kind === "stems" ? comfortableReach(snapshot, rootId) : null;

export interface ReachedTree {
  snapshot: TreeSnapshot;
  /** Blood relatives the reach leaves out. */
  left: number;
}

/**
 * A tree held to relatives up to `reach` degrees from `rootId`: a child
 * stays linked to its parents only where both ends are that close. Partners
 * stay beside whom they married; everyone else is left out, so no distant
 * relative stands alone on stems or a timeline.
 */
export const reachTree = (
  snapshot: TreeSnapshot,
  rootId: string,
  reach: number | null
): ReachedTree => {
  if (reach === null || !snapshot.persons.has(rootId)) {
    return { left: 0, snapshot };
  }
  const degrees = degreesFrom(snapshot, rootId);
  const near = (id: string) => (degrees.get(id) ?? Infinity) <= reach;
  const keeps = (link: FamilyChild) =>
    near(link.childId) &&
    (snapshot.partnersByFamily.get(link.familyId) ?? []).some((partner) =>
      near(partner.personId)
    );
  const familiesByChild = new Map<string, readonly FamilyChild[]>();
  for (const [id, links] of snapshot.familiesByChild) {
    familiesByChild.set(id, links.filter(keeps));
  }
  const childrenByFamily = new Map<string, readonly FamilyChild[]>();
  for (const [id, links] of snapshot.childrenByFamily) {
    childrenByFamily.set(id, links.filter(keeps));
  }
  let left = 0;
  for (const degree of degrees.values()) {
    if (degree > reach) {
      left += 1;
    }
  }
  // Who stays at all: the relatives that close and whom they married.
  // Anyone else would stand on stems or a timeline as a lone island.
  const kept = new Set<string>();
  for (const [id, degree] of degrees) {
    if (degree > reach) {
      continue;
    }
    kept.add(id);
    for (const familyId of snapshot.familiesByPartner.get(id) ?? []) {
      for (const partner of snapshot.partnersByFamily.get(familyId) ?? []) {
        kept.add(partner.personId);
      }
    }
  }
  const persons = new Map([...snapshot.persons].filter(([id]) => kept.has(id)));
  return {
    left,
    snapshot: { ...snapshot, childrenByFamily, familiesByChild, persons },
  };
};
