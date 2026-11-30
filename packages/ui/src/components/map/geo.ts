import type { TreeSnapshot } from "@tilia/core";

const MAX_DEPTH = 16;

export interface Coordinates {
  lat: number;
  lng: number;
  /** The place itself has none; these belong to a place it lies in. */
  approximate: boolean;
}

/**
 * Where a place is: its own coordinates, else those of the nearest
 * enclosing place (a farm without coordinates is shown at its village).
 */
export const coordinatesOf = (
  snapshot: TreeSnapshot,
  placeId: string | null | undefined
): Coordinates | null => {
  let current = placeId ? snapshot.places.get(placeId) : undefined;
  let approximate = false;
  for (let depth = 0; current && depth < MAX_DEPTH; depth += 1) {
    if (current.lat !== null && current.lng !== null) {
      return { approximate, lat: current.lat, lng: current.lng };
    }
    approximate = true;
    current = current.parentId
      ? snapshot.places.get(current.parentId)
      : undefined;
  }
  return null;
};

/** One thing that happened at a place, in the words shown to the user. */
export interface PlaceVisit {
  placeId: string | null;
  title: string;
  /** Short date for display, e.g. a year. */
  when: string;
  /** Sort key (Julian Day Number); `null` for undated visits. */
  sort: number | null;
}

export interface MapStop extends Coordinates {
  placeId: string;
  /** 1-based, in order of first appearance. */
  number: number;
  visits: PlaceVisit[];
}

export interface Journey {
  stops: MapStop[];
  /** Chronological way through the stops, as `[lng, lat]` pairs. */
  path: [number, number][];
  /** Visits whose place has no coordinates anywhere up its hierarchy. */
  unplaced: number;
}

/**
 * Turns dated events into numbered stops and the path between them. Stops
 * are numbered chronologically; undated visits join their place's stop or
 * come last, and never bend the path.
 */
export const buildJourney = (
  snapshot: TreeSnapshot,
  visits: readonly PlaceVisit[]
): Journey => {
  const ordered = visits
    .filter((visit) => visit.placeId !== null)
    .toSorted(
      (a, b) =>
        (a.sort ?? Number.MAX_SAFE_INTEGER) -
        (b.sort ?? Number.MAX_SAFE_INTEGER)
    );
  const byPlace = new Map<string, MapStop>();
  const path: [number, number][] = [];
  let unplaced = 0;
  let previous: string | null = null;
  for (const visit of ordered) {
    const placeId = visit.placeId ?? "";
    const coordinates = coordinatesOf(snapshot, placeId);
    if (!coordinates) {
      unplaced += 1;
      continue;
    }
    let stop = byPlace.get(placeId);
    if (!stop) {
      stop = { ...coordinates, number: byPlace.size + 1, placeId, visits: [] };
      byPlace.set(placeId, stop);
    }
    stop.visits.push(visit);
    if (visit.sort !== null && previous !== placeId) {
      path.push([stop.lng, stop.lat]);
      previous = placeId;
    }
  }
  return { path, stops: [...byPlace.values()], unplaced };
};
