import type { TreeSnapshot } from "@tilia/core";

import type { Selection, Visit } from "./select";

const EMPTY: readonly never[] = [];

/** The shown ones among `personIds`. */
const shown = (selection: Selection, personIds: readonly string[]): Visit[] =>
  personIds.flatMap((personId) => selection.visits.get(personId) ?? []);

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
      children: shown(
        selection,
        (snapshot.childrenByFamily.get(familyId) ?? EMPTY).map(
          (child) => child.childId
        )
      ),
      partners: shown(
        selection,
        (snapshot.partnersByFamily.get(familyId) ?? EMPTY).map(
          (partner) => partner.personId
        )
      ),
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
