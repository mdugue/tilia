import { placeChain } from "@urahn/core";
import type { PlaceType, TreeSnapshot } from "@urahn/core";

export interface Coordinates {
  lat: number;
  lng: number;
  /** The place itself has none; these belong to a place it lies in. */
  approximate: boolean;
}

const MAX_LAT = 90;
const MAX_LNG = 180;

/** A file may name a place beyond the poles: that is nowhere on a map. */
export const isOnEarth = ({
  lat,
  lng,
}: Pick<Coordinates, "lat" | "lng">): boolean =>
  Math.abs(lat) <= MAX_LAT && Math.abs(lng) <= MAX_LNG;

/**
 * Where a place is: its own coordinates, else those of the nearest
 * enclosing place (a farm without coordinates is shown at its village).
 */
export const coordinatesOf = (
  snapshot: TreeSnapshot,
  placeId: string | null | undefined
): Coordinates | null => {
  for (const { id, lat, lng } of placeId ? placeChain(snapshot, placeId) : []) {
    if (lat !== null && lng !== null && isOnEarth({ lat, lng })) {
      return { approximate: id !== placeId, lat, lng };
    }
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

export interface MapStop<
  Visit extends PlaceVisit = PlaceVisit,
> extends PlaceSpot {
  /** 1-based, in order of first appearance. */
  number: number;
  visits: Visit[];
}

interface JourneyStep<Visit extends PlaceVisit = PlaceVisit> {
  visit: Visit;
  stop: MapStop<Visit>;
}

export interface Journey<Visit extends PlaceVisit = PlaceVisit> {
  stops: MapStop<Visit>[];
  /** The dated visits that have a stop, in order: what can be travelled. */
  steps: JourneyStep<Visit>[];
  /** Visits whose place has no coordinates anywhere up its hierarchy. */
  unplaced: number;
}

/** A place as somebody is shown at it. */
export interface PlaceSpot extends Coordinates {
  /** The village or town (`settlementOf`). */
  placeId: string;
}

/**
 * Where something that names a place stands on every map: at its village or
 * town, or at the church itself where the village is not on the map yet.
 */
export const spotOf = (
  snapshot: TreeSnapshot,
  namedId: string | null | undefined
): PlaceSpot | null => {
  if (!namedId) {
    return null;
  }
  const placeId = settlementOf(snapshot, namedId);
  const own = coordinatesOf(snapshot, placeId);
  const at = own && !own.approximate ? own : coordinatesOf(snapshot, namedId);
  return at && { ...at, placeId };
};

/**
 * Turns dated events into numbered stops and the steps between them. Stops
 * are numbered chronologically; undated visits join their place's stop or
 * come last, and never bend the way. What happened in one village is one
 * stop, whichever church or farm it names (`settlementOf`).
 */
export const buildJourney = <Visit extends PlaceVisit>(
  snapshot: TreeSnapshot,
  visits: readonly Visit[]
): Journey<Visit> => {
  const ordered = visits
    .filter((visit) => visit.placeId !== null)
    .toSorted(
      (a, b) =>
        (a.sort ?? Number.MAX_SAFE_INTEGER) -
        (b.sort ?? Number.MAX_SAFE_INTEGER)
    );
  const byPlace = new Map<string, MapStop<Visit>>();
  let unplaced = 0;
  const steps: JourneyStep<Visit>[] = [];
  for (const visit of ordered) {
    const spot = spotOf(snapshot, visit.placeId);
    if (!spot) {
      unplaced += 1;
      continue;
    }
    let stop = byPlace.get(spot.placeId);
    if (!stop) {
      stop = { ...spot, number: byPlace.size + 1, visits: [] };
      byPlace.set(spot.placeId, stop);
    }
    stop.visits.push(visit);
    if (visit.sort !== null) {
      steps.push({ stop, visit });
    }
  }
  return { steps, stops: [...byPlace.values()], unplaced };
};
