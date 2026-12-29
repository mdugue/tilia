import { addPlaceName, placeChain, placeLabel, plainName } from "@urahn/core";
import type { Place, PlaceType, TreeSnapshot, Tx } from "@urahn/core";

import type { GeocodeHit, GeocodeLevel } from "../../components/map/geocode";
import { addLevels } from "../../lib/new-place";
import { INSIDE_SETTLEMENT } from "../../lib/place-path";
import { foundPositionText, positionOf } from "./position";
import type { Position } from "./position";

/*
 * What a hit of the lookup means for a place of the tree. It fills only
 * what is empty; what differs from something entered is offered beside it.
 * Places the tree has are used, and only the levels everyone needs are
 * made: the town of a district or a church, the state and the country.
 * Counties change too often to be made from what they are today.
 */

/** Where a hit lies in this tree. */
export interface ParentPlan {
  /** The known place, or the known place the new ones are made in. */
  parentId: string | null;
  /** Places to make, innermost first. */
  create: GeocodeLevel[];
  /** "Freital, Sachsen, Deutschland". */
  label: string;
}

const TOWNS: ReadonlySet<PlaceType> = new Set(["village", "city"]);
/** Levels above the towns; a place of one is never taken for the other. */
const WIDE: ReadonlySet<PlaceType> = new Set(["country", "region", "state"]);

/** The levels to make when the tree lacks them. */
const neededLevels = (
  hit: Pick<GeocodeHit, "levels" | "type">
): ReadonlySet<GeocodeLevel> => {
  const needed = new Set<GeocodeLevel>();
  const town = hit.levels.find((level) => TOWNS.has(level.type));
  // What lies in a town: its town is worth making.
  if (town && INSIDE_SETTLEMENT.has(hit.type)) {
    needed.add(town);
  }
  // A country without states has regions in their place.
  const state =
    hit.levels.find((level) => level.type === "state") ??
    hit.levels.findLast((level) => level.type === "region");
  if (state) {
    needed.add(state);
  }
  const country = hit.levels.find((level) => level.type === "country");
  if (country) {
    needed.add(country);
  }
  return needed;
};

const isKindOf = (place: Place, { type }: GeocodeLevel): boolean => {
  if (place.type === type) {
    return true;
  }
  if (type === "county" || place.type === "county") {
    // Counties are called like their main town ("Meißen"), which is
    // another place; one without a kind is more likely that town.
    return false;
  }
  if (place.type === "other") {
    return true;
  }
  if (place.type === "building") {
    return false;
  }
  if (type === "country" || place.type === "country") {
    // "Bundesland / Staat" at the top level is a country to many.
    return place.type === "state" && place.parentId === null;
  }
  return WIDE.has(place.type) === WIDE.has(type);
};

const namesOfPlace = (snapshot: TreeSnapshot, place: Place): string[] =>
  [
    place.name,
    ...(snapshot.placeNamesByPlace.get(place.id) ?? []).map(({ name }) => name),
  ].map(plainName);

/** Whether states and countries around `place` are those of the hit. */
const liesAlike = (
  snapshot: TreeSnapshot,
  place: Place,
  around: ReadonlySet<string>
): boolean =>
  placeChain(snapshot, place.id)
    .slice(1)
    .filter((outer) => outer.type === "state" || outer.type === "country")
    .every((outer) =>
      namesOfPlace(snapshot, outer).some((name) => around.has(name))
    );

interface NamedPlace {
  place: Place;
  /** Its own and its further names, as `plainName` compares them. */
  names: string[];
}

/** Everything a level is called, as `plainName` compares it. */
const namesOfLevel = ({ name, also = [] }: GeocodeLevel): string[] =>
  [name, ...also].map(plainName);

const named = new WeakMap<TreeSnapshot, readonly NamedPlace[]>();

/** All places with their names, worked out once for a whole list of hits. */
const namedPlaces = (snapshot: TreeSnapshot): readonly NamedPlace[] => {
  const all =
    named.get(snapshot) ??
    [...snapshot.places.values()].map((place) => ({
      names: namesOfPlace(snapshot, place),
      place,
    }));
  named.set(snapshot, all);
  return all;
};

/** The places that can be a level of the hit, read once for all levels. */
const placesAround = (
  snapshot: TreeSnapshot,
  hit: Pick<GeocodeHit, "levels">,
  hidden: ReadonlySet<string>
): NamedPlace[] => {
  const around = new Set(hit.levels.flatMap(namesOfLevel));
  return namedPlaces(snapshot).filter(
    ({ names, place }) =>
      !hidden.has(place.id) &&
      names.some((name) => around.has(name)) &&
      liesAlike(snapshot, place, around)
  );
};

/** The place of the tree that is `level`; the one placed best, if several. */
const knownLevel = (
  candidates: readonly NamedPlace[],
  level: GeocodeLevel
): Place | undefined => {
  const said = namesOfLevel(level);
  const rank = (place: Place): number =>
    (place.type === level.type ? 2 : 0) + (place.parentId === null ? 0 : 1);
  return candidates
    .filter(
      ({ names, place }) =>
        names.some((name) => said.includes(name)) && isKindOf(place, level)
    )
    .map(({ place }) => place)
    .toSorted((a, b) => rank(b) - rank(a) || a.id.localeCompare(b.id))[0];
};

/**
 * What the hit lies in: the innermost level the tree knows, with the needed
 * levels inside it to make. `hidden` are places it cannot lie in: itself
 * and what lies in it.
 */
export const planParent = (
  snapshot: TreeSnapshot,
  hit: Pick<GeocodeHit, "levels" | "type">,
  hidden: ReadonlySet<string> = new Set()
): ParentPlan | null => {
  const needed = neededLevels(hit);
  const candidates = placesAround(snapshot, hit, hidden);
  const create: GeocodeLevel[] = [];
  let parentId: string | null = null;
  for (const level of hit.levels) {
    const known = knownLevel(candidates, level);
    if (known) {
      parentId = known.id;
      break;
    }
    if (needed.has(level)) {
      create.push(level);
    }
  }
  if (parentId === null && create.length === 0) {
    return null;
  }
  return {
    create,
    label: [
      ...create.map((level) => level.name),
      ...(parentId === null ? [] : [placeLabel(snapshot, parentId)]),
    ].join(", "),
    parentId,
  };
};

/** Makes what the plan misses; resolves to the place to lie in. */
export const makeParent = (tx: Tx, plan: ParentPlan): string | null =>
  addLevels(tx, plan.create, plan.parentId);

/** Those of `names` the place does not have yet; its own name stays. */
export const missingNames = (
  names: GeocodeHit["names"],
  has: readonly string[]
): GeocodeHit["names"] => {
  const seen = new Set(has.map(plainName));
  return names.filter(({ name }) => {
    const said = plainName(name);
    if (seen.has(said)) {
      return false;
    }
    seen.add(said);
    return true;
  });
};

export const addNames = (
  tx: Tx,
  placeId: string,
  names: GeocodeHit["names"]
): void => {
  for (const { name, language } of names) {
    addPlaceName(tx, placeId, { language, name });
  }
};

/** What a place holds that a hit can fill. */
export interface Fillable {
  type: PlaceType;
  parentId: string | null;
  /** The text of the field, as `parsePosition` reads it. */
  position: string;
}

export type FillField = keyof Fillable;

/** About a kilometre: nearer is the same place, seen from another corner. */
const SAME_SPOT = 0.01;

/** The kind and the position to take from the hit, of the named `fields`. */
export const takenValues = (
  hit: GeocodeHit,
  fields: readonly FillField[]
): Partial<Pick<Fillable, "position" | "type">> => ({
  ...(fields.includes("position") ? { position: foundPositionText(hit) } : {}),
  ...(fields.includes("type") ? { type: hit.type } : {}),
});

const isSameSpot = (text: string, hit: Position): boolean => {
  const at = positionOf(text);
  return (
    at !== null &&
    Math.abs(at.lat - hit.lat) < SAME_SPOT &&
    Math.abs(at.lng - hit.lng) < SAME_SPOT
  );
};

/** Sorts what the hit says into empty fields and ones that say otherwise. */
export const compareHit = (
  snapshot: TreeSnapshot,
  hit: Pick<GeocodeHit, "type"> & { lat: number | null; lng: number | null },
  plan: ParentPlan | null,
  holds: Fillable
): { empty: FillField[]; differs: FillField[] } => {
  const empty: FillField[] = [];
  const differs: FillField[] = [];
  if (hit.type !== "other" && holds.type !== hit.type) {
    (holds.type === "other" ? empty : differs).push("type");
  }
  if (plan) {
    // Lying in the county within that state already says more.
    const around =
      holds.parentId === null ? [] : placeChain(snapshot, holds.parentId);
    const isSaid =
      plan.create.length === 0 && around.some(({ id }) => id === plan.parentId);
    if (holds.parentId === null) {
      empty.push("parentId");
    } else if (!isSaid) {
      differs.push("parentId");
    }
  }
  const { lat, lng } = hit;
  if (lat !== null && lng !== null) {
    if (holds.position.trim() === "") {
      empty.push("position");
    } else if (!isSameSpot(holds.position, { lat, lng })) {
      differs.push("position");
    }
  }
  return { differs, empty };
};
