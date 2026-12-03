import { birthOf, childrenOf } from "./selectors";
import type { TreeSnapshot } from "./types";

/** A named line of the family: the person it begins with and its size. */
export interface Lineage {
  name: string;
  /** The person the line begins with. */
  founderId: string;
  /** Everyone who descends from the founder, each counted once. */
  descendants: number;
}

const countDescendants = (
  snapshot: TreeSnapshot,
  founderId: string
): number => {
  const seen = new Set<string>([founderId]);
  const queue = [founderId];
  for (const personId of queue) {
    for (const { childId } of childrenOf(snapshot, personId)) {
      if (!seen.has(childId) && snapshot.persons.has(childId)) {
        seen.add(childId);
        queue.push(childId);
      }
    }
  }
  return seen.size - 1;
};

/**
 * The lines of a project, oldest founder first; founders without a known
 * birth follow, and the name decides between equals.
 */
export const lineagesOf = (
  snapshot: TreeSnapshot,
  locale = "de"
): Lineage[] => {
  const collator = new Intl.Collator(locale, { sensitivity: "base" });
  const found: (Lineage & { born: number })[] = [];
  for (const person of snapshot.persons.values()) {
    const name = person.lineage?.trim();
    if (name) {
      found.push({
        born:
          birthOf(snapshot, person.id)?.dateSortMin ?? Number.POSITIVE_INFINITY,
        descendants: countDescendants(snapshot, person.id),
        founderId: person.id,
        name,
      });
    }
  }
  return found
    .toSorted(
      (left, right) =>
        (left.born === right.born ? 0 : Math.sign(left.born - right.born)) ||
        collator.compare(left.name, right.name)
    )
    .map(({ born: _born, ...lineage }) => lineage);
};
