import { childrenOf, parentsOf } from "../snapshot/selectors";
import type { TreeSnapshot } from "../snapshot/types";

type Neighbours = (personId: string) => Set<string>;

const parentSet =
  (snapshot: TreeSnapshot): Neighbours =>
  (personId) =>
    new Set(parentsOf(snapshot, personId).map((link) => link.parentId));

const childSet =
  (snapshot: TreeSnapshot): Neighbours =>
  (personId) =>
    new Set(childrenOf(snapshot, personId).map((link) => link.childId));

const countAlive = (ids: Set<string>, alive: Set<string>): number => {
  let count = 0;
  for (const id of ids) {
    if (alive.has(id)) {
      count += 1;
    }
  }
  return count;
};

/**
 * Removes (repeatedly) every person that has no remaining neighbour in the
 * `towards` direction. Linear in the number of links.
 */
const trim = (
  alive: Set<string>,
  towards: Neighbours,
  away: Neighbours
): void => {
  const degree = new Map<string, number>();
  const queue: string[] = [];
  for (const personId of alive) {
    const count = countAlive(towards(personId), alive);
    degree.set(personId, count);
    if (count === 0) {
      queue.push(personId);
    }
  }
  for (let personId = queue.pop(); personId; personId = queue.pop()) {
    alive.delete(personId);
    for (const next of away(personId)) {
      const count = (degree.get(next) ?? 0) - 1;
      degree.set(next, count);
      if (count === 0 && alive.has(next)) {
        queue.push(next);
      }
    }
  }
};

/** Whether the person can be reached by walking up from themselves. */
export const isOwnAncestor = (
  snapshot: TreeSnapshot,
  personId: string,
  within?: ReadonlySet<string>
): boolean => {
  const seen = new Set<string>();
  const stack = [personId];
  for (let current = stack.pop(); current; current = stack.pop()) {
    for (const link of parentsOf(snapshot, current)) {
      if (link.parentId === personId) {
        return true;
      }
      const isAllowed = within?.has(link.parentId) ?? true;
      if (isAllowed && !seen.has(link.parentId)) {
        seen.add(link.parentId);
        stack.push(link.parentId);
      }
    }
  }
  return false;
};

/**
 * Everyone who is their own ancestor. Persons without ancestors or without
 * descendants are peeled away first (linear); what remains lies on or
 * between cycles and is verified individually — empty for sound data.
 */
export const findCyclePersons = (snapshot: TreeSnapshot): string[] => {
  const alive = new Set(snapshot.persons.keys());
  const parents = parentSet(snapshot);
  const children = childSet(snapshot);
  trim(alive, parents, children);
  trim(alive, children, parents);
  return [...alive].filter((personId) =>
    isOwnAncestor(snapshot, personId, alive)
  );
};
