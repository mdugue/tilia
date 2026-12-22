import { childrenOf, parentsOf, partnersOf } from "@urahn/core";
import type { FamilyChild, TreeSnapshot } from "@urahn/core";

import type { PosterKind } from "./layout";

/**
 * How closely each blood relative is related to `rootId`, counted as
 * German law and most of Europe count it (§ 1589 BGB): one step for every
 * birth between them, so a parent is 1, a sibling 2, a cousin 4. The way
 * goes up to an ancestor and down from there, never up again: the other
 * parent of one's own child is no relative by that.
 */
export const degreesFrom = (
  snapshot: TreeSnapshot,
  rootId: string
): Map<string, number> => {
  const up = new Map([[rootId, 0]]);
  // A map also hands out what is added while it is walked, here in the
  // order of the steps.
  for (const [id, degree] of up) {
    for (const { parentId } of parentsOf(snapshot, id)) {
      if (!up.has(parentId)) {
        up.set(parentId, degree + 1);
      }
    }
  }
  const rings: string[][] = [];
  for (const [id, degree] of up) {
    (rings[degree] ??= []).push(id);
  }
  const degrees = new Map<string, number>();
  for (let degree = 0; degree < rings.length; degree += 1) {
    for (const id of rings[degree] ?? []) {
      if (degrees.has(id)) {
        continue;
      }
      degrees.set(id, degree);
      for (const { childId } of childrenOf(snapshot, id)) {
        (rings[degree + 1] ??= []).push(childId);
      }
    }
  }
  return degrees;
};

/**
 * The same, counted from each of the person's partners as well: a poster
 * of everyone shows whom a partner brings, their parents and the children
 * they have with someone else, as near as the person's own.
 */
const degreesWithPartners = (
  snapshot: TreeSnapshot,
  rootId: string
): Map<string, number> => {
  const degrees = degreesFrom(snapshot, rootId);
  const partners = new Set<string>();
  for (const { partnerId } of partnersOf(snapshot, rootId)) {
    if (partnerId !== null && !degrees.has(partnerId)) {
      partners.add(partnerId);
    }
  }
  for (const partner of partners) {
    for (const [id, degree] of degreesFrom(snapshot, partner)) {
      degrees.set(id, Math.min(degree, degrees.get(id) ?? Infinity));
    }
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
  const degrees = [...degreesWithPartners(snapshot, rootId).values()];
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

/**
 * The reach a poster has: as chosen, else the one it begins with.
 * `startedAt` is that one while nothing is chosen.
 */
export const reachNow = (
  chosen: number | null | undefined,
  first: number | null,
  offered: boolean
): { reach: number | null; startedAt: number | null } => {
  if (!offered) {
    return { reach: null, startedAt: null };
  }
  return chosen === undefined
    ? { reach: first, startedAt: first }
    : { reach: chosen, startedAt: null };
};

export interface ReachedTree {
  snapshot: TreeSnapshot;
  /** Relatives the reach leaves out. */
  left: number;
}

/**
 * A tree held to relatives up to `reach` degrees from `rootId`: a child
 * stays linked to its parents only where both ends are that close. Partners
 * stay beside whom they married; everyone else is left out, so no distant
 * relative stands alone on stems or a timeline. With `partnersToo` the
 * families of the person's own partners count like their own.
 */
export const reachTree = (
  snapshot: TreeSnapshot,
  rootId: string,
  reach: number | null,
  partnersToo = false
): ReachedTree => {
  if (reach === null || !snapshot.persons.has(rootId)) {
    return { left: 0, snapshot };
  }
  const degrees = partnersToo
    ? degreesWithPartners(snapshot, rootId)
    : degreesFrom(snapshot, rootId);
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
