import {
  ancestorsOf,
  birthOf,
  childrenOf,
  descendantsOf,
  eventsOfPerson,
  parentsOf,
  partnersOf,
  principalEvent,
} from "@urahn/core";
import type { LifeEvent, TreeSnapshot } from "@urahn/core";

import { kilometres } from "../../components/map/camera";
import type { GeoPoint } from "../../components/map/camera";
import { coordinatesOf, settlementOf } from "../../components/map/geo";
import { momentOf, yearsOf } from "../family/years";

/*
 * Where the persons of a tree were, and when. Nothing here is a claim of its
 * own: a person stands where the last event that has a place puts them, one
 * of their own or the birth of a child.
 */

export interface Spot extends GeoPoint {
  placeId: string;
}

export interface Station extends Spot {
  /** The moment, in years: 1848.5 is the middle of 1848. */
  year: number;
}

export interface Life {
  personId: string;
  /** Where the person was born, or the first place they are known at. */
  origin: Spot;
  /** The dated places, in order. */
  stations: Station[];
  from: number;
  to: number;
}

export const spotOf = (
  snapshot: TreeSnapshot,
  eventPlaceId: string | null | undefined
): Spot | null => {
  if (!eventPlaceId) {
    return null;
  }
  const placeId = settlementOf(snapshot, eventPlaceId);
  const own = coordinatesOf(snapshot, placeId);
  const at = own?.approximate
    ? (coordinatesOf(snapshot, eventPlaceId) ?? own)
    : (own ?? coordinatesOf(snapshot, eventPlaceId));
  return at ? { lat: at.lat, lng: at.lng, placeId } : null;
};

/** A place somebody was at, and when, whether or not it is on a map. */
export interface Stay {
  /** The place of the event itself: a village, or a church in it. */
  placeId: string;
  year: number;
}

/** The dated places of a life: its own events and the births of children. */
export const staysOf = (snapshot: TreeSnapshot, personId: string): Stay[] => {
  const events: (LifeEvent | undefined)[] = [];
  for (const { event, role } of eventsOfPerson(snapshot, personId)) {
    if (role === "principal") {
      events.push(event);
    }
  }
  for (const { childId, relation } of childrenOf(snapshot, personId)) {
    if (relation === "biological" || relation === "unknown") {
      events.push(birthOf(snapshot, childId));
    }
  }
  return events
    .flatMap((event): Stay[] => {
      const year = momentOf(event);
      return event?.placeId && !event.isNegated && year !== null
        ? [{ placeId: event.placeId, year }]
        : [];
    })
    .toSorted((a, b) => a.year - b.year);
};

const stationsOf = (snapshot: TreeSnapshot, personId: string): Station[] =>
  staysOf(snapshot, personId).flatMap(({ placeId, year }) => {
    const spot = spotOf(snapshot, placeId);
    return spot ? [{ ...spot, year }] : [];
  });

/** A person's places and years; `null` when none of their places is on a map. */
export const lifeOf = (
  snapshot: TreeSnapshot,
  personId: string,
  now: number
): Life | null => {
  const stations = stationsOf(snapshot, personId);
  const born = birthOf(snapshot, personId);
  const baptised = principalEvent(snapshot, personId, ["baptism"]);
  const origin =
    spotOf(snapshot, born?.placeId) ??
    spotOf(snapshot, baptised?.placeId) ??
    stations[0];
  if (!origin) {
    return null;
  }
  const years = yearsOf(snapshot, personId, now);
  const from = years?.from ?? now;
  const to = years?.to ?? now;
  return {
    from,
    origin,
    personId,
    stations,
    to,
  };
};

const nearest = (found: Map<string, number[]>): string[] =>
  [...found]
    .toSorted((a, b) => (a[1][0] ?? 0) - (b[1][0] ?? 0))
    .map(([id]) => id);

/**
 * `ids` with the nearest to the person in the centre first: they are the
 * faces seen where a place has more persons than room.
 */
export const nearestFirst = (
  snapshot: TreeSnapshot,
  rootId: string,
  ids: readonly string[]
): string[] => {
  const wanted = new Set(ids);
  const ordered = new Set([rootId]);
  for (const { partnerId } of partnersOf(snapshot, rootId)) {
    if (partnerId) {
      ordered.add(partnerId);
    }
  }
  for (const id of [
    ...nearest(ancestorsOf(snapshot, rootId)),
    ...nearest(descendantsOf(snapshot, rootId)),
    ...ids,
  ]) {
    ordered.add(id);
  }
  return [...ordered].filter((id) => wanted.has(id));
};

/** The person in the centre with their ancestors and descendants. */
export const straightLine = (
  snapshot: TreeSnapshot,
  rootId: string
): ReadonlySet<string> =>
  new Set([
    rootId,
    ...ancestorsOf(snapshot, rootId).keys(),
    ...descendantsOf(snapshot, rootId).keys(),
  ]);

/** Persons at one place. */
export interface Gathering extends Spot {
  personIds: string[];
}

/** Somebody between two places. */
export interface Way {
  personId: string;
  from: Spot;
  to: Spot;
}

const gather = (
  all: Map<string, Gathering>,
  { placeId, lat, lng }: Spot,
  personId: string
): void => {
  const known = all.get(placeId);
  if (known) {
    known.personIds.push(personId);
  } else {
    all.set(placeId, { lat, lng, personIds: [personId], placeId });
  }
};

/** Everybody where their life began: the map without a year. */
export const originsOf = (lives: readonly Life[]): Gathering[] => {
  const all = new Map<string, Gathering>();
  for (const { origin, personId } of lives) {
    gather(all, origin, personId);
  }
  return [...all.values()];
};

/** Where one life is at a moment: at a place, or between two. */
export const whereAt = (
  life: Life,
  year: number,
  wayYears: number
): { at: Spot } | { from: Spot; to: Spot; along: number } | null => {
  if (year < life.from || year > life.to) {
    return null;
  }
  let at: Station | Spot = life.origin;
  let since = life.from;
  for (const next of life.stations) {
    if (next.year > year) {
      // On the way there, over the last part of the time between.
      const takes = Math.min(wayYears, (next.year - since) / 2);
      const along = takes > 0 ? 1 - (next.year - year) / takes : 0;
      return along > 0 && next.placeId !== at.placeId
        ? { along, from: at, to: next }
        : { at };
    }
    at = next;
    since = next.year;
  }
  return { at };
};

export interface YearScene {
  gatherings: Gathering[];
  /** Who is on the way, the nearest to the tree's person first. */
  ways: Way[];
  living: number;
}

export const sceneAt = (
  lives: readonly Life[],
  year: number,
  wayYears: number
): YearScene => {
  const all = new Map<string, Gathering>();
  const ways: Way[] = [];
  let living = 0;
  for (const life of lives) {
    const where = whereAt(life, year, wayYears);
    if (where) {
      living += 1;
      if ("at" in where) {
        gather(all, where.at, life.personId);
      } else {
        ways.push({
          from: where.from,
          personId: life.personId,
          to: where.to,
        });
      }
    }
  }
  return { gatherings: [...all.values()], living, ways };
};

/** A line between two places, and how many it stands for. */
export interface Tie {
  key: string;
  from: Spot;
  to: Spot;
  count: number;
}

const tieUp = (ties: Map<string, Tie>, from: Spot, to: Spot): void => {
  if (from.placeId === to.placeId) {
    return;
  }
  const key = `${from.placeId}>${to.placeId}`;
  const known = ties.get(key);
  if (known) {
    known.count += 1;
  } else {
    ties.set(key, { count: 1, from, key, to });
  }
};

/** From where the parents were born to where their children were. */
export const generationTies = (
  snapshot: TreeSnapshot,
  lives: readonly Life[]
): Tie[] => {
  const origins = new Map(lives.map((life) => [life.personId, life.origin]));
  const ties = new Map<string, Tie>();
  for (const { origin, personId } of lives) {
    for (const { parentId, relation } of parentsOf(snapshot, personId)) {
      const from = origins.get(parentId);
      if (from && relation !== "step") {
        tieUp(ties, from, origin);
      }
    }
  }
  return [...ties.values()];
};

/** A move that is over, and the year it ended. */
export interface Trail {
  from: Spot;
  to: Spot;
  year: number;
}

/** Every move of every life, the earliest first. */
export const trailsOf = (lives: readonly Life[]): Trail[] => {
  const trails: Trail[] = [];
  for (const life of lives) {
    let from: Spot = life.origin;
    for (const to of life.stations) {
      if (to.placeId !== from.placeId && to.year <= life.to) {
        trails.push({ from, to, year: to.year });
      }
      from = to;
    }
  }
  return trails.toSorted((a, b) => a.year - b.year);
};

/** Places so near on the screen that they are shown as one. */
export interface Cluster {
  /** The place it is named after, and stands at. */
  main: Gathering;
  others: Gathering[];
  personIds: string[];
}

/** The room one place needs on the screen, in pixels. */
const ROOM = { height: 74, width: 116 } as const;

/**
 * Puts places together that would lie on each other. `weight` says which
 * place gives its name; it does not change with the year, so a name stays
 * while the years go by. `at` is where a place lies, in pixels.
 */
export const clustersOf = (
  gatherings: readonly Gathering[],
  weight: (placeId: string) => number,
  at: (spot: Spot) => { x: number; y: number }
): Cluster[] => {
  const clusters: { x: number; y: number; cluster: Cluster }[] = [];
  const ordered = gatherings.toSorted(
    (a, b) => weight(b.placeId) - weight(a.placeId)
  );
  for (const gathering of ordered) {
    const { x, y } = at(gathering);
    const near = clusters.find(
      (one) =>
        Math.abs(one.x - x) < ROOM.width && Math.abs(one.y - y) < ROOM.height
    );
    if (near) {
      near.cluster.others.push(gathering);
      near.cluster.personIds.push(...gathering.personIds);
    } else {
      clusters.push({
        cluster: {
          main: gathering,
          others: [],
          personIds: [...gathering.personIds],
        },
        x,
        y,
      });
    }
  }
  return clusters.map(({ cluster }) => cluster);
};

/** Beyond this from the middle of the family a place is far away. */
const FAR_KM = 1200;
/** Home is a picture of its own when this share of the persons is there. */
const MOST = 0.7;

const median = (values: readonly number[]): number =>
  values.toSorted((a, b) => a - b)[Math.floor(values.length / 2)] ?? 0;

/**
 * What the map opens with: every place, unless a few went far. One cousin
 * in New York would make a dot of the villages everybody else is from; the
 * lines then lead out of the picture, and "show all" shows where to.
 */
export const heartOf = (lives: readonly Life[]): Spot[] => {
  const origins = lives.map(({ origin }) => origin);
  const middle = {
    lat: median(origins.map(({ lat }) => lat)),
    lng: median(origins.map(({ lng }) => lng)),
  };
  const isNear = (spot: Spot) => kilometres(middle, spot) <= FAR_KM;
  const all = lives.flatMap(({ origin, stations }) => [origin, ...stations]);
  return origins.filter(isNear).length >= origins.length * MOST
    ? all.filter(isNear)
    : all;
};

/** How many lives touch each place, whenever that was. */
export const livesByPlace = (lives: readonly Life[]): Map<string, number> => {
  const counts = new Map<string, number>();
  for (const { origin, stations } of lives) {
    const places = new Set([origin, ...stations].map(({ placeId }) => placeId));
    for (const placeId of places) {
      counts.set(placeId, (counts.get(placeId) ?? 0) + 1);
    }
  }
  return counts;
};
