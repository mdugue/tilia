import {
  ancestorsOf,
  birthOf,
  childrenOf,
  deathOf,
  descendantsOf,
  eventsOfPerson,
  fromCanonical,
  isTreatedAsLiving,
  isWideDate,
  kilometres,
  momentOfJdn,
  parentsOf,
  partnersOf,
  principalEvent,
} from "@urahn/core";
import type { HistoricalDate, LifeEvent, TreeSnapshot } from "@urahn/core";

import type { GeoPoint } from "../../components/map/camera";
import { spotOf } from "../../components/map/geo";
import type { MapPeople } from "../../state/router";
import { chronoKey } from "../person/timeline";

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

const dateOf = (event: LifeEvent | undefined): HistoricalDate | null =>
  event?.dateValue && !event.isNegated ? fromCanonical(event.dateValue) : null;

const yearsOf = (event: LifeEvent): number | null => {
  const jdn = chronoKey(event);
  return jdn === null ? null : momentOfJdn(jdn);
};

/** "Before", "after", "until": a bound, and not when it happened. */
const isBound = (date: HistoricalDate): boolean =>
  date.kind === "before" ||
  date.kind === "after" ||
  (date.kind === "period" && !date.from);

/**
 * The moment of an event; `null` where its date names no year, and for one
 * that did not happen.
 */
const momentOf = (event: LifeEvent | undefined): number | null => {
  const date = dateOf(event);
  return !event || !date || isBound(date) || isWideDate(date)
    ? null
    : yearsOf(event);
};

/** Until when somebody lived at least: "died after 1900" names no year. */
const livedUntil = (death: LifeEvent | undefined): number | null =>
  death && dateOf(death)?.kind === "after" ? yearsOf(death) : null;

/** The place of an event that happened. */
const placeOf = (event: LifeEvent | undefined): string | null =>
  event && !event.isNegated ? event.placeId : null;

/** A place somebody was at, and when, whether or not it is on a map. */
export interface Stay {
  /** The place of the event itself: a village, or a church in it. */
  placeId: string;
  year: number;
}

/**
 * The dated places of a life: its own events and the births of children.
 * What came after the death (a burial elsewhere, a child born later) moved
 * nobody.
 */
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
  const died = momentOf(deathOf(snapshot, personId));
  return events
    .flatMap((event): Stay[] => {
      const placeId = placeOf(event);
      const year = momentOf(event);
      return placeId && year !== null && (died === null || year <= died)
        ? [{ placeId, year }]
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
    spotOf(snapshot, placeOf(born)) ??
    spotOf(snapshot, placeOf(baptised)) ??
    stations[0];
  if (!origin) {
    return null;
  }
  const first = stations[0]?.year;
  const last = stations.at(-1)?.year;
  const from = momentOf(born) ?? momentOf(baptised) ?? first ?? now;
  const death = deathOf(snapshot, personId);
  const end =
    momentOf(death) ??
    (isTreatedAsLiving(snapshot, personId)
      ? now
      : Math.max(last ?? from, livedUntil(death) ?? from));
  return {
    from,
    origin,
    personId,
    stations,
    to: Math.max(from, end),
  };
};

const nearest = (found: Map<string, number[]>): string[] =>
  [...found]
    .toSorted((a, b) => (a[1][0] ?? 0) - (b[1][0] ?? 0))
    .map(([id]) => id);

/**
 * Whose places the map shows, the nearest first: they are the faces seen
 * where a place has more persons than room.
 */
export const peopleOf = (
  snapshot: TreeSnapshot,
  rootId: string,
  who: MapPeople
): string[] => {
  const people = new Set([rootId]);
  if (who !== "ancestors") {
    for (const { partnerId } of partnersOf(snapshot, rootId)) {
      if (partnerId) {
        people.add(partnerId);
      }
    }
  }
  const kin = [
    ...(who === "descendants" ? [] : nearest(ancestorsOf(snapshot, rootId))),
    ...(who === "ancestors" ? [] : nearest(descendantsOf(snapshot, rootId))),
    ...(who === "all" ? snapshot.persons.keys() : []),
  ];
  for (const id of kin) {
    people.add(id);
  }
  return [...people];
};

/** Persons at one place. */
export interface Gathering extends Spot {
  personIds: string[];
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
  ways: Life[];
}

export const sceneAt = (
  lives: readonly Life[],
  year: number,
  wayYears: number
): YearScene => {
  const all = new Map<string, Gathering>();
  const ways: Life[] = [];
  for (const life of lives) {
    const where = whereAt(life, year, wayYears);
    if (where) {
      if ("at" in where) {
        gather(all, where.at, life.personId);
      } else {
        ways.push(life);
      }
    }
  }
  return { gatherings: [...all.values()], ways };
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

export interface Span {
  from: number;
  to: number;
}

/** The years the lives cover, whole years; `null` when there are none. */
export const spanOf = (lives: readonly Life[]): Span | null => {
  let from = Number.POSITIVE_INFINITY;
  let to = Number.NEGATIVE_INFINITY;
  for (const life of lives) {
    if (life.stations.length > 0) {
      from = Math.min(from, life.from);
      to = Math.max(to, life.to);
    }
  }
  return to > from ? { from: Math.floor(from), to: Math.floor(to) } : null;
};

/** How many are alive at a moment. */
export const livingAt = (lives: readonly Life[], year: number): number => {
  let count = 0;
  for (const { from, to } of lives) {
    if (from <= year && to >= year) {
      count += 1;
    }
  }
  return count;
};

/** How many are alive over the span, in `steps` equal parts of it. */
export const livingCurve = (
  lives: readonly Life[],
  { from, to }: Span,
  steps: number
): number[] =>
  Array.from({ length: steps + 1 }, (_unused, step) =>
    livingAt(lives, from + ((to - from) * step) / steps)
  );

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

/** Every place the lives touch, once. */
export const spotsOf = (lives: readonly Life[]): Spot[] => {
  const spots = new Map<string, Spot>();
  for (const { origin, stations } of lives) {
    for (const spot of [origin, ...stations]) {
      if (!spots.has(spot.placeId)) {
        spots.set(spot.placeId, spot);
      }
    }
  }
  return [...spots.values()];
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
  const all = spotsOf(lives);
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
