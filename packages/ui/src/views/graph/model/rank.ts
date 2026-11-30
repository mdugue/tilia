import type { TreeSnapshot } from "@tilia/core";

import type { Selection, Visit } from "./select";

const EMPTY: readonly never[] = [];

const shownPartners = (
  snapshot: TreeSnapshot,
  selection: Selection,
  familyId: string
): Visit[] => {
  const result: Visit[] = [];
  for (const partner of snapshot.partnersByFamily.get(familyId) ?? EMPTY) {
    const visit = selection.visits.get(partner.personId);
    if (visit) {
      result.push(visit);
    }
  }
  return result;
};

const shownChildren = (
  snapshot: TreeSnapshot,
  selection: Selection,
  familyId: string
): Visit[] => {
  const result: Visit[] = [];
  for (const child of snapshot.childrenByFamily.get(familyId) ?? EMPTY) {
    const visit = selection.visits.get(child.childId);
    if (visit) {
      result.push(visit);
    }
  }
  return result;
};

const lowest = (visits: readonly Visit[]): number =>
  Math.max(...visits.map((visit) => visit.rank));

/**
 * Makes one union consistent: every child below every partner. On the
 * ancestor side (child rank ≤ 0) the parents move up, on the descendant
 * side the child moves down, so the focus person always stays at rank 0.
 */
const settleUnion = (partners: Visit[], children: Visit[]): boolean => {
  let changed = false;
  for (const child of children) {
    if (child.rank > lowest(partners)) {
      continue;
    }
    changed = true;
    if (child.rank > 0) {
      child.rank = lowest(partners) + 1;
      continue;
    }
    for (const partner of partners) {
      partner.rank = Math.min(partner.rank, child.rank - 1);
    }
  }
  return changed;
};

/**
 * Resolves conflicting generation ranks (pedigree collapse over paths of
 * different length) deterministically. Bounded, so cyclic data terminates.
 */
export const settleRanks = (
  snapshot: TreeSnapshot,
  selection: Selection
): void => {
  const unions = [...selection.families]
    .map((familyId) => ({
      children: shownChildren(snapshot, selection, familyId),
      partners: shownPartners(snapshot, selection, familyId),
    }))
    .filter((union) => union.partners.length > 0 && union.children.length > 0);
  const maxPasses = selection.visits.size + 1;
  for (let pass = 0; pass < maxPasses; pass += 1) {
    let changed = false;
    for (const union of unions) {
      changed = settleUnion(union.partners, union.children) || changed;
    }
    if (!changed) {
      return;
    }
  }
};
