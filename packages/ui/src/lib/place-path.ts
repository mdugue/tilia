import { placeChain } from "@urahn/core";
import type { TreeSnapshot } from "@urahn/core";

const NO_PLACE: readonly string[] = [];

/**
 * Looks up the ids of a place and of everything it lies in, innermost
 * first. A register asks for the same few places for thousands of rows, so
 * every place is walked once and its rows share one array.
 */
export const placePathsOf = (
  snapshot: TreeSnapshot
): ((placeId: string | null | undefined) => readonly string[]) => {
  const paths = new Map<string, readonly string[]>();
  return (placeId) => {
    if (!placeId) {
      return NO_PLACE;
    }
    let path = paths.get(placeId);
    if (!path) {
      path = placeChain(snapshot, placeId).map((place) => place.id);
      paths.set(placeId, path);
    }
    return path;
  };
};
