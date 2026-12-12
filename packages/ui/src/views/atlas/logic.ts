import {
  birthOf,
  childrenOf,
  deathOf,
  eventsOfPerson,
  fromCanonical,
  isTreatedAsLiving,
  parentsOf,
  placeChain,
  yearOf,
} from "@urahn/core";
import type { EventType, LifeEvent, TreeSnapshot } from "@urahn/core";

import { coordinatesOf } from "../../components/map/geo";

/** Where a person was in a year, as far as an event places them. */
export interface Station {
  personId: string;
  placeId: string;
  year: number;
  lat: number;
  lng: number;
  type: EventType;
}

export interface Life {
  personId: string;
  from: number;
  to: number;
  stations: Station[];
}

const PLACING: ReadonlySet<EventType> = new Set([
  "birth",
  "baptism",
  "residence",
  "marriage",
  "emigration",
  "immigration",
  "occupation",
  "census",
  "death",
  "burial",
]);

/**
 * The settlement a place belongs to: a church, a farm or a cemetery is
 * shown as the village or town it stands in, so a family baptised in the
 * church and buried in the churchyard is one dot, not three.
 */
export const settlementOf = (
  snapshot: TreeSnapshot,
  placeId: string
): string => {
  for (const place of placeChain(snapshot, placeId)) {
    if (place.type !== "building" && place.type !== "other") {
      return place.id;
    }
  }
  return placeId;
};

const yearOfEvent = (event: LifeEvent | undefined): number | null =>
  event?.dateValue ? yearOf(fromCanonical(event.dateValue)) : null;

/**
 * Every person whose events can be placed on a map, with the years they
 * lived. A living person lives until this year; someone dead without a
 * recorded death until their last placed event.
 */
const stationsOf = (snapshot: TreeSnapshot, personId: string): Station[] => {
  const stations: Station[] = [];
  for (const { event, role } of eventsOfPerson(snapshot, personId)) {
    if (role !== "principal" || !PLACING.has(event.type) || event.isNegated) {
      continue;
    }
    const year = yearOfEvent(event);
    if (year === null || !event.placeId) {
      continue;
    }
    const placeId = settlementOf(snapshot, event.placeId);
    const at =
      coordinatesOf(snapshot, placeId) ??
      coordinatesOf(snapshot, event.placeId);
    if (at) {
      stations.push({
        lat: at.lat,
        lng: at.lng,
        personId,
        placeId,
        type: event.type,
        year,
      });
    }
  }
  return stations.toSorted((a, b) => a.year - b.year);
};

export const buildLives = (
  snapshot: TreeSnapshot,
  thisYear: number
): Life[] => {
  const lives: Life[] = [];
  for (const personId of snapshot.persons.keys()) {
    const stations = stationsOf(snapshot, personId);
    const [start] = stations;
    if (!start) {
      continue;
    }
    const last = stations.at(-1)?.year ?? start.year;
    const from = yearOfEvent(birthOf(snapshot, personId)) ?? start.year;
    const died = yearOfEvent(deathOf(snapshot, personId));
    const to =
      died ?? (isTreatedAsLiving(snapshot, personId) ? thisYear : last);
    lives.push({
      from,
      personId,
      stations,
      to: Math.max(to, from),
    });
  }
  return lives;
};

export const yearSpan = (lives: readonly Life[]): [number, number] => {
  let min = Number.POSITIVE_INFINITY;
  let max = Number.NEGATIVE_INFINITY;
  for (const life of lives) {
    min = Math.min(min, life.from);
    max = Math.max(max, life.to);
  }
  return Number.isFinite(min) ? [min, max] : [0, 0];
};

/** Where a living person stands in a year: their latest station so far. */
const stationAt = (life: Life, year: number): Station | undefined => {
  let [current] = life.stations;
  for (const station of life.stations) {
    if (station.year <= year) {
      current = station;
    }
  }
  return current;
};

export interface Gathering {
  placeId: string;
  lat: number;
  lng: number;
  personIds: string[];
}

/** The places where the family lives in a year, most people first. */
export const gatheringsIn = (
  lives: readonly Life[],
  year: number
): Gathering[] => {
  const byPlace = new Map<string, Gathering>();
  for (const life of lives) {
    if (year < life.from || year > life.to) {
      continue;
    }
    const station = stationAt(life, year);
    if (!station) {
      continue;
    }
    const known = byPlace.get(station.placeId);
    if (known) {
      known.personIds.push(life.personId);
    } else {
      byPlace.set(station.placeId, {
        lat: station.lat,
        lng: station.lng,
        personIds: [life.personId],
        placeId: station.placeId,
      });
    }
  }
  return [...byPlace.values()].toSorted(
    (a, b) => b.personIds.length - a.personIds.length
  );
};

export interface Move {
  personId: string;
  from: Station;
  to: Station;
  /** Years since the move; 0 is this year. */
  age: number;
}

/** Moves of the last `window` years: from one station to a far one. */
export const movesBefore = (
  lives: readonly Life[],
  year: number,
  window: number
): Move[] => {
  const moves: Move[] = [];
  for (const life of lives) {
    for (let index = 1; index < life.stations.length; index += 1) {
      const from = life.stations[index - 1];
      const to = life.stations[index];
      if (!(from && to) || to.year > year || year - to.year > window) {
        continue;
      }
      const far =
        Math.abs(from.lat - to.lat) + Math.abs(from.lng - to.lng) > 0.05;
      if (far) {
        moves.push({ age: year - to.year, from, personId: life.personId, to });
      }
    }
  }
  return moves.toSorted((a, b) => a.age - b.age);
};

const ARC_STEPS = 32;
const ARC_BEND = 0.22;

/** A gentle arc between two points, as `[lng, lat]` pairs for a line. */
export const arcBetween = (
  from: { lat: number; lng: number },
  to: { lat: number; lng: number }
): [number, number][] => {
  const dx = to.lng - from.lng;
  const dy = to.lat - from.lat;
  const control = {
    lat: (from.lat + to.lat) / 2 + dx * ARC_BEND,
    lng: (from.lng + to.lng) / 2 - dy * ARC_BEND,
  };
  const points: [number, number][] = [];
  for (let step = 0; step <= ARC_STEPS; step += 1) {
    const t = step / ARC_STEPS;
    const a = (1 - t) ** 2;
    const b = 2 * (1 - t) * t;
    const c = t ** 2;
    points.push([
      a * from.lng + b * control.lng + c * to.lng,
      a * from.lat + b * control.lat + c * to.lat,
    ]);
  }
  return points;
};

/** Julian Day Number of 1 July of a year, near enough to compare years. */
const midYearJdn = (year: number): number =>
  Math.floor(365.25 * (year + 4716)) - 1524 + 182;

/**
 * The name a place had in a year, from its dated names ("Breslau" until
 * 1945, "Wrocław" after); else its own name.
 */
export const nameInYear = (
  snapshot: TreeSnapshot,
  placeId: string,
  year: number
): string => {
  const jdn = midYearJdn(year);
  const dated = (snapshot.placeNamesByPlace.get(placeId) ?? []).find(
    (name) =>
      (name.dateSortMin !== null || name.dateSortMax !== null) &&
      (name.dateSortMin === null || jdn >= name.dateSortMin) &&
      (name.dateSortMax === null || jdn <= name.dateSortMax)
  );
  return dated?.name ?? snapshot.places.get(placeId)?.name ?? "";
};

const EARTH_KM = 6371;

/** Distance between two points on the earth, in kilometres. */
export const kilometres = (
  from: { lat: number; lng: number },
  to: { lat: number; lng: number }
): number => {
  const rad = Math.PI / 180;
  const dLat = (to.lat - from.lat) * rad;
  const dLng = (to.lng - from.lng) * rad;
  const a =
    Math.sin(dLat / 2) ** 2 +
    Math.cos(from.lat * rad) * Math.cos(to.lat * rad) * Math.sin(dLng / 2) ** 2;
  return 2 * EARTH_KM * Math.asin(Math.sqrt(a));
};

/** A move this far is a journey: across a sea, to another country. */
export const JOURNEY_KM = 600;

export const isJourney = (move: Move): boolean =>
  kilometres(move.from, move.to) >= JOURNEY_KM;

/**
 * The sides of a family: the grandparents of the person a project is
 * about (or the parents, or that person, as far as the tree goes). Every
 * relative by blood belongs to the side they are nearest to, counted in
 * steps from parent to child; partners who married in belong to none.
 */
export interface Sides {
  rootIds: string[];
  sideOf: ReadonlyMap<string, number>;
}

const SIDE_DEPTH = 2;

const sideRoots = (snapshot: TreeSnapshot, homeId: string): string[] => {
  let roots = [homeId];
  for (let depth = 0; depth < SIDE_DEPTH; depth += 1) {
    const next = roots.flatMap((id) =>
      parentsOf(snapshot, id)
        .filter(
          (link) =>
            link.relation === "biological" || link.relation === "unknown"
        )
        .map((link) => link.parentId)
    );
    if (next.length === 0) {
      break;
    }
    roots = next;
  }
  return [...new Set(roots)];
};

export const sidesOf = (
  snapshot: TreeSnapshot,
  homeId: string | undefined
): Sides => {
  if (!(homeId && snapshot.persons.has(homeId))) {
    return { rootIds: [], sideOf: new Map() };
  }
  const rootIds = sideRoots(snapshot, homeId);
  const sideOf = new Map<string, number>();
  let wave: string[] = [];
  for (const [index, rootId] of rootIds.entries()) {
    sideOf.set(rootId, index);
    wave.push(rootId);
  }
  // The home person and their parents stand between the sides.
  const between = new Set<string>([homeId]);
  for (const link of parentsOf(snapshot, homeId)) {
    between.add(link.parentId);
  }
  while (wave.length > 0) {
    const next: string[] = [];
    for (const id of wave) {
      const side = sideOf.get(id) ?? -1;
      const kin = [
        ...parentsOf(snapshot, id).map((link) => link.parentId),
        ...childrenOf(snapshot, id).map((link) => link.childId),
      ];
      for (const other of kin) {
        if (!sideOf.has(other) && !between.has(other)) {
          sideOf.set(other, side);
          next.push(other);
        }
      }
    }
    wave = next;
  }
  return { rootIds, sideOf };
};

type Bounds = [[number, number], [number, number]];

/** A part of the world the family lived in: home, or where some went. */
export interface Region {
  key: string;
  /** The country most of its places belong to, as the tree names it. */
  name: string;
  bounds: Bounds;
  placeIds: ReadonlySet<string>;
  /** Its place with the most stations. */
  heartId: string;
}

interface Spot {
  placeId: string;
  lat: number;
  lng: number;
  stations: number;
}

const boundsOf = (spots: readonly Spot[]): Bounds => {
  let west = Number.POSITIVE_INFINITY;
  let east = Number.NEGATIVE_INFINITY;
  let south = Number.POSITIVE_INFINITY;
  let north = Number.NEGATIVE_INFINITY;
  for (const spot of spots) {
    west = Math.min(west, spot.lng);
    east = Math.max(east, spot.lng);
    south = Math.min(south, spot.lat);
    north = Math.max(north, spot.lat);
  }
  return [
    [west, south],
    [east, north],
  ];
};

const countryOf = (snapshot: TreeSnapshot, placeId: string): string =>
  placeChain(snapshot, placeId).at(-1)?.name ?? "";

/** Places closer than this to another place of a region belong to it. */
const REGION_KM = JOURNEY_KM;

/**
 * Groups every place of the family into regions: places that lie within a
 * journey of each other form one. Home comes first (the most stations), so
 * the map can frame it, and the places overseas are regions of their own
 * instead of shrinking home to a speck.
 */
export const regionsOf = (
  snapshot: TreeSnapshot,
  lives: readonly Life[]
): Region[] => {
  const spots = new Map<string, Spot>();
  for (const life of lives) {
    for (const station of life.stations) {
      const known = spots.get(station.placeId);
      if (known) {
        known.stations += 1;
      } else {
        spots.set(station.placeId, {
          lat: station.lat,
          lng: station.lng,
          placeId: station.placeId,
          stations: 1,
        });
      }
    }
  }
  const unclaimed = new Set(spots.values());
  const groups: Spot[][] = [];
  for (const start of spots.values()) {
    if (!unclaimed.has(start)) {
      continue;
    }
    unclaimed.delete(start);
    const group = [start];
    // The group grows while it is read: each new place may reach further.
    for (const current of group) {
      for (const other of unclaimed) {
        if (kilometres(current, other) <= REGION_KM) {
          unclaimed.delete(other);
          group.push(other);
        }
      }
    }
    groups.push(group);
  }
  const weight = (group: readonly Spot[]) => {
    let sum = 0;
    for (const spot of group) {
      sum += spot.stations;
    }
    return sum;
  };
  return groups
    .toSorted((a, b) => weight(b) - weight(a))
    .map((group): Region => {
      const countries = new Map<string, number>();
      for (const spot of group) {
        const country = countryOf(snapshot, spot.placeId);
        countries.set(country, (countries.get(country) ?? 0) + spot.stations);
      }
      const [[name] = [""]] = [...countries.entries()].toSorted(
        (a, b) => b[1] - a[1]
      );
      const placeIds = new Set(group.map((spot) => spot.placeId));
      const [heart] = group.toSorted((a, b) => b.stations - a.stations);
      const [key = name] = [...placeIds].toSorted();
      return {
        bounds: boundsOf(group),
        heartId: heart?.placeId ?? "",
        key,
        name,
        placeIds,
      };
    });
};

/** The frame around every place, for the whole world at once. */
export const worldBounds = (regions: readonly Region[]): Bounds | null => {
  const [first] = regions;
  if (!first) {
    return null;
  }
  let [[west, south], [east, north]] = first.bounds;
  for (const region of regions) {
    const [[w, s], [e, n]] = region.bounds;
    west = Math.min(west, w);
    south = Math.min(south, s);
    east = Math.max(east, e);
    north = Math.max(north, n);
  }
  return [
    [west, south],
    [east, north],
  ];
};

/** How many of the family live in a region in a year. */
export const peopleIn = (
  region: Region,
  gatherings: readonly Gathering[]
): number => {
  let sum = 0;
  for (const gathering of gatherings) {
    if (region.placeIds.has(gathering.placeId)) {
      sum += gathering.personIds.length;
    }
  }
  return sum;
};

export interface Activity {
  /** Births per year, from the first year on. */
  births: number[];
  /** Years in which someone went on a journey. */
  journeys: number[];
}

/** What happened year by year, for the strip under the slider. */
export const activityOf = (
  lives: readonly Life[],
  first: number,
  last: number
): Activity => {
  const births = Array.from({ length: last - first + 1 }, () => 0);
  const journeys = new Set<number>();
  for (const life of lives) {
    const at = life.from - first;
    if (at >= 0 && at < births.length) {
      births[at] = (births[at] ?? 0) + 1;
    }
    for (let index = 1; index < life.stations.length; index += 1) {
      const from = life.stations[index - 1];
      const to = life.stations[index];
      if (from && to && kilometres(from, to) >= JOURNEY_KM) {
        journeys.add(to.year);
      }
    }
  }
  return { births, journeys: [...journeys].toSorted((a, b) => a - b) };
};
