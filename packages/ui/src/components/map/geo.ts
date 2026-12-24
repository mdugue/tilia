import { placeChain } from "@urahn/core";
import type { PlaceType, TreeSnapshot } from "@urahn/core";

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

/** What people live in and move between. */
const SETTLEMENTS: ReadonlySet<PlaceType> = new Set([
  "city",
  "district",
  "municipality",
  "parish",
  "village",
]);
/** What stands in one: a church, a farm, a cemetery. */
const WITHIN: ReadonlySet<PlaceType> = new Set(["building", "other"]);

/**
 * The village or town a place belongs to: who was baptised in the church
 * and buried in the churchyard has been in one place, not in three. A
 * church that lies directly in a county stays itself, and so does a place
 * without a kind that has its own spot on the map.
 */
export const settlementOf = (
  snapshot: TreeSnapshot,
  placeId: string
): string => {
  const own = snapshot.places.get(placeId);
  if (own?.type === "other" && own.lat !== null) {
    return placeId;
  }
  for (const place of placeChain(snapshot, placeId)) {
    if (SETTLEMENTS.has(place.type)) {
      return place.id;
    }
    if (!WITHIN.has(place.type)) {
      break;
    }
  }
  return placeId;
};

/** One thing that happened at a place, in the words shown to the user. */
export interface PlaceVisit {
  /** What it is, for whatever else shows it (the event's id). */
  key: string;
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

export interface JourneyStep {
  visit: PlaceVisit;
  stop: MapStop;
}

export interface Journey {
  stops: MapStop[];
  /** Chronological way through the stops, as `[lng, lat]` pairs. */
  path: [number, number][];
  /** The dated visits that have a stop, in order: what can be travelled. */
  steps: JourneyStep[];
  /** Visits whose place has no coordinates anywhere up its hierarchy. */
  unplaced: number;
}

/** The place's own spot; `null` where only something around it has one. */
const ownSpot = (
  snapshot: TreeSnapshot,
  placeId: string
): Coordinates | null => {
  const found = coordinatesOf(snapshot, placeId);
  return found?.approximate ? null : found;
};

/**
 * Turns dated events into numbered stops and the path between them. Stops
 * are numbered chronologically; undated visits join their place's stop or
 * come last, and never bend the path. What happened in one village is one
 * stop, whichever church or farm it names (`settlementOf`).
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
  const steps: JourneyStep[] = [];
  let previous: string | null = null;
  for (const visit of ordered) {
    const placeId = settlementOf(snapshot, visit.placeId ?? "");
    // A church may be on the map while its village is not yet.
    const coordinates =
      ownSpot(snapshot, placeId) ?? coordinatesOf(snapshot, visit.placeId);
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
    if (visit.sort !== null) {
      steps.push({ stop, visit });
      if (previous !== placeId) {
        path.push([stop.lng, stop.lat]);
        previous = placeId;
      }
    }
  }
  return { path, steps, stops: [...byPlace.values()], unplaced };
};
