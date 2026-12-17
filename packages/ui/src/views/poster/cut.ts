import { ancestorsOf, descendantsOf } from "@urahn/core";
import type { FamilyChild, TreeSnapshot } from "@urahn/core";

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
