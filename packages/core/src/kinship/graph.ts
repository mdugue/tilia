import type { ParentRelation } from "../schema";
import { childrenOf, parentsOf } from "../snapshot/selectors";
import type { TreeSnapshot } from "../snapshot/types";
import type { LineageOptions } from "./types";

export const DEFAULT_MAX_GENERATIONS = 40;

const BIOLOGICAL_RELATIONS: ReadonlySet<ParentRelation> = new Set([
  "biological",
  "unknown",
]);

/** `unknown` is treated like `biological`: nothing says otherwise. */
export const isBiological = (relation: ParentRelation): boolean =>
  BIOLOGICAL_RELATIONS.has(relation);

/**
 * One generation of a bounded breadth-first walk: every person reached at
 * that distance, mapped to the neighbours of the previous generation through
 * which they were reached (needed to tell lowest common ancestors apart and
 * to rebuild paths).
 */
export type Level = Map<string, Set<string>>;

type Neighbours = (personId: string) => string[];

const expand = (frontier: Level, neighbours: Neighbours): Level => {
  const next: Level = new Map();
  for (const personId of frontier.keys()) {
    for (const neighbour of neighbours(personId)) {
      const via = next.get(neighbour);
      if (via) {
        via.add(personId);
      } else {
        next.set(neighbour, new Set([personId]));
      }
    }
  }
  return next;
};

/**
 * Generation-wise walk. Terminates after `maxGenerations` levels, so cycles
 * in corrupt data cannot hang it; a level never holds a person twice, so the
 * work per level is bounded by the number of links.
 */
const walk = (
  startId: string,
  neighbours: Neighbours,
  maxGenerations: number
): Level[] => {
  let frontier: Level = new Map([[startId, new Set<string>()]]);
  const levels: Level[] = [frontier];
  for (let generation = 1; generation <= maxGenerations; generation += 1) {
    frontier = expand(frontier, neighbours);
    if (frontier.size === 0) {
      break;
    }
    levels.push(frontier);
  }
  return levels;
};

const parentIds =
  (snapshot: TreeSnapshot, biologicalOnly: boolean): Neighbours =>
  (personId) => {
    const result: string[] = [];
    for (const link of parentsOf(snapshot, personId)) {
      if (!biologicalOnly || isBiological(link.relation)) {
        result.push(link.parentId);
      }
    }
    return result;
  };

const childIds =
  (snapshot: TreeSnapshot, biologicalOnly: boolean): Neighbours =>
  (personId) => {
    const result: string[] = [];
    for (const link of childrenOf(snapshot, personId)) {
      if (!biologicalOnly || isBiological(link.relation)) {
        result.push(link.childId);
      }
    }
    return result;
  };

/** Level 0 holds only the person; level n the ancestors n generations up. */
export const ancestorLevels = (
  snapshot: TreeSnapshot,
  personId: string,
  options: LineageOptions = {}
): Level[] =>
  walk(
    personId,
    parentIds(snapshot, options.biologicalOnly ?? false),
    options.maxGenerations ?? DEFAULT_MAX_GENERATIONS
  );

const toDistances = (levels: Level[]): Map<string, number[]> => {
  const result = new Map<string, number[]>();
  for (const [generation, level] of levels.entries()) {
    if (generation === 0) {
      continue;
    }
    for (const personId of level.keys()) {
      const list = result.get(personId);
      if (list) {
        list.push(generation);
      } else {
        result.set(personId, [generation]);
      }
    }
  }
  return result;
};

/**
 * Ancestor id -> every generation distance at which that ancestor occurs
 * (ascending). Several entries mean implex / pedigree collapse. The person
 * is not included (unless corrupt data makes them their own ancestor).
 */
export const ancestorsOf = (
  snapshot: TreeSnapshot,
  personId: string,
  options: LineageOptions = {}
): Map<string, number[]> =>
  toDistances(ancestorLevels(snapshot, personId, options));

/** Descendant id -> every generation distance (ascending). */
export const descendantsOf = (
  snapshot: TreeSnapshot,
  personId: string,
  options: LineageOptions = {}
): Map<string, number[]> =>
  toDistances(
    walk(
      personId,
      childIds(snapshot, options.biologicalOnly ?? false),
      options.maxGenerations ?? DEFAULT_MAX_GENERATIONS
    )
  );
