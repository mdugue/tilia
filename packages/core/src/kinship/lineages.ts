import { collatorFor } from "../collator";
import { birthOf } from "../snapshot/selectors";
import type { TreeSnapshot } from "../snapshot/types";
import { descendantsOf } from "./graph";

/** A named line of the family: the person it begins with and its size. */
export interface Lineage {
  name: string;
  /** The person the line begins with. */
  founderId: string;
  /** Everyone who descends from the founder, each counted once. */
  descendants: number;
}

/**
 * The lines of a project, oldest founder first; founders without a known
 * birth follow, and the name decides between equals.
 */
export const lineagesOf = (
  snapshot: TreeSnapshot,
  locale = "de"
): Lineage[] => {
  const collator = collatorFor(locale);
  const found: (Lineage & { born: number })[] = [];
  for (const person of snapshot.persons.values()) {
    const name = person.lineage;
    if (name) {
      found.push({
        born:
          birthOf(snapshot, person.id)?.dateSortMin ?? Number.POSITIVE_INFINITY,
        descendants: descendantsOf(snapshot, person.id).size,
        founderId: person.id,
        name,
      });
    }
  }
  return found
    .toSorted(
      (left, right) =>
        left.born - right.born || collator.compare(left.name, right.name)
    )
    .map(({ born: _born, ...lineage }) => lineage);
};
