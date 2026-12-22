import { placeChain } from "@urahn/core";
import type { PlaceType, TreeSnapshot } from "@urahn/core";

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

/** Places that lie inside a village or town and are known by it. */
export const INSIDE_SETTLEMENT: ReadonlySet<PlaceType> = new Set([
  "building",
  "district",
]);

/**
 * A place as a column names it: the village or town first, so a church reads
 * "Hirschbronn, Pfarrkirche St. Georg" and a cut-off end still says where.
 * Anything else is its own name; the full chain belongs in a title.
 */
export const shortPlaceLabel = (
  snapshot: TreeSnapshot,
  placeId: string | null | undefined
): string => {
  const place = placeId ? snapshot.places.get(placeId) : undefined;
  if (!place) {
    return "";
  }
  const parent = place.parentId
    ? snapshot.places.get(place.parentId)
    : undefined;
  return parent && INSIDE_SETTLEMENT.has(place.type)
    ? `${parent.name}, ${place.name}`
    : place.name;
};
