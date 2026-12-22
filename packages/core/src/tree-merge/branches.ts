import { relativesOf } from "../snapshot/selectors";
import type { KinRelation } from "../snapshot/selectors";
import type { TreeSnapshot } from "../snapshot/types";

/** Persons of a file who are new here and belong together. */
export interface NewBranch {
  /** The nearest to a known person first. */
  ids: string[];
  /**
   * The known persons the branch hangs on, by their row id in the file, and
   * what its nearest persons are to them; `null` when it hangs on nobody.
   */
  tie: { relation: KinRelation; to: string[] } | null;
}

/** A branch hangs on a person, or on a couple. */
const MOST_ANCHORS = 2;

/** What says most about a branch that hangs on known persons in many ways. */
const TELLING: readonly KinRelation[] = ["parent", "child", "partner"];

/** What somebody is to a person who is `relation` to them. */
const REVERSED: Record<KinRelation, KinRelation> = {
  child: "parent",
  parent: "child",
  partner: "partner",
};

interface Link {
  knownId: string;
  relation: KinRelation;
}

const tieOf = (links: readonly Link[]): NewBranch["tie"] => {
  const relation = TELLING.find((kind) =>
    links.some((link) => link.relation === kind)
  );
  if (!relation) {
    return null;
  }
  const counts = new Map<string, number>();
  for (const link of links) {
    if (link.relation === relation) {
      counts.set(link.knownId, (counts.get(link.knownId) ?? 0) + 1);
    }
  }
  const most = Math.max(...counts.values());
  const anchors = [...counts].filter(([, count]) => count === most);
  return {
    relation,
    to: anchors.slice(0, MOST_ANCHORS).map(([knownId]) => knownId),
  };
};

/**
 * The new persons of a file in branches: who is connected without a known
 * person in between, each branch with the known person it hangs on. Large
 * branches come first, those that hang on nobody last.
 */
export const branchesOf = (
  incoming: TreeSnapshot,
  newIds: ReadonlySet<string>
): NewBranch[] => {
  const seen = new Set<string>();
  const nextTo: string[] = [];
  const others: string[] = [];
  for (const id of newIds) {
    const isNext = relativesOf(incoming, id).some(
      ([, relativeId]) => !newIds.has(relativeId)
    );
    (isNext ? nextTo : others).push(id);
  }
  const branches: NewBranch[] = [];
  // Started at the known persons, a branch is walked outwards from them.
  for (const start of [...nextTo, ...others]) {
    if (seen.has(start)) {
      continue;
    }
    seen.add(start);
    const ids = [start];
    const links: Link[] = [];
    // The list grows while it is walked; an array's iterator follows.
    for (const id of ids) {
      for (const [relation, relativeId] of relativesOf(incoming, id)) {
        if (!newIds.has(relativeId)) {
          links.push({
            knownId: relativeId,
            relation: REVERSED[relation],
          });
        } else if (!seen.has(relativeId)) {
          seen.add(relativeId);
          ids.push(relativeId);
        }
      }
    }
    branches.push({ ids, tie: tieOf(links) });
  }
  return branches.toSorted(
    (a, b) =>
      Number(a.tie === null) - Number(b.tie === null) ||
      b.ids.length - a.ids.length
  );
};
