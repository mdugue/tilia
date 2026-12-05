import {
  birthOf,
  deathOf,
  eventsOfPerson,
  fromCanonical,
  isTreatedAsLiving,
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

const yearOfEvent = (event: LifeEvent | undefined): number | null =>
  event?.dateValue ? yearOf(fromCanonical(event.dateValue)) : null;

/**
 * Every person whose events can be placed on a map, with the years they
 * lived. A living person lives until this year; someone dead without a
 * recorded death until their last placed event.
 */
export const buildLives = (
  snapshot: TreeSnapshot,
  thisYear: number
): Life[] => {
  const lives: Life[] = [];
  for (const personId of snapshot.persons.keys()) {
    const stations: Station[] = [];
    for (const { event, role } of eventsOfPerson(snapshot, personId)) {
      if (role !== "principal" || !PLACING.has(event.type) || event.isNegated) {
        continue;
      }
      const year = yearOfEvent(event);
      const at = coordinatesOf(snapshot, event.placeId);
      if (year === null || !at || !event.placeId) {
        continue;
      }
      stations.push({
        lat: at.lat,
        lng: at.lng,
        personId,
        placeId: event.placeId,
        type: event.type,
        year,
      });
    }
    if (stations.length === 0) {
      continue;
    }
    stations.sort((a, b) => a.year - b.year);
    const first = stations[0]?.year ?? thisYear;
    const last = stations.at(-1)?.year ?? first;
    const from = yearOfEvent(birthOf(snapshot, personId)) ?? first;
    const died = yearOfEvent(deathOf(snapshot, personId));
    const to =
      died ?? (isTreatedAsLiving(snapshot, personId) ? thisYear : last);
    lives.push({ from, personId, stations, to: Math.max(to, from) });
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
    const key = `${station.lat.toFixed(3)}:${station.lng.toFixed(3)}`;
    const known = byPlace.get(key);
    if (known) {
      known.personIds.push(life.personId);
    } else {
      byPlace.set(key, {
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
