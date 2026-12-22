import {
  addPlace,
  addPlaceName,
  placeChain,
  placeLabel,
  plainName,
} from "@urahn/core";
import type { Place, PlaceType, TreeSnapshot, Tx } from "@urahn/core";

import type { GeocodeHit, GeocodeLevel } from "../../components/map/geocode";
import { parsePosition, positionText } from "./position";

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
/** What lies in a town: its town is worth making. */
const IN_A_TOWN: ReadonlySet<PlaceType> = new Set(["building", "district"]);
/** Levels above the towns; a place of one is never taken for the other. */
const WIDE: ReadonlySet<PlaceType> = new Set(["country", "region", "state"]);

/** The levels to make when the tree lacks them. */
const neededLevels = (hit: GeocodeHit): ReadonlySet<GeocodeLevel> => {
  const needed = new Set<GeocodeLevel>();
  const town = hit.levels.find((level) => TOWNS.has(level.type));
  if (town && IN_A_TOWN.has(hit.type)) {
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
  if (place.type === "other" || place.type === type) {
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
  levels: readonly GeocodeLevel[]
): boolean => {
  const around = new Set(levels.map((level) => plainName(level.name)));
  return placeChain(snapshot, place.id)
    .slice(1)
    .filter((outer) => outer.type === "state" || outer.type === "country")
    .every((outer) =>
      namesOfPlace(snapshot, outer).some((name) => around.has(name))
    );
};

/** The place of the tree that is `level`; the one placed best, if several. */
const knownLevel = (
  snapshot: TreeSnapshot,
  hit: GeocodeHit,
  level: GeocodeLevel,
  hidden: ReadonlySet<string>
): Place | undefined => {
  const said = plainName(level.name);
  const rank = (place: Place): number =>
    (place.type === level.type ? 2 : 0) + (place.parentId === null ? 0 : 1);
  return [...snapshot.places.values()]
    .filter(
      (place) =>
        !hidden.has(place.id) &&
        isKindOf(place, level) &&
        namesOfPlace(snapshot, place).includes(said) &&
        liesAlike(snapshot, place, hit.levels)
    )
    .toSorted((a, b) => rank(b) - rank(a) || a.id.localeCompare(b.id))[0];
};

/**
 * What the hit lies in: the innermost level the tree knows, with the needed
 * levels inside it to make. `hidden` are places it cannot lie in: itself
 * and what lies in it.
 */
export const planParent = (
  snapshot: TreeSnapshot,
  hit: GeocodeHit,
  hidden: ReadonlySet<string> = new Set()
): ParentPlan | null => {
  const needed = neededLevels(hit);
  const create: GeocodeLevel[] = [];
  let parentId: string | null = null;
  for (const level of hit.levels) {
    const known = knownLevel(snapshot, hit, level, hidden);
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
export const makeParent = (tx: Tx, plan: ParentPlan): string | null => {
  let { parentId } = plan;
  for (const { name, type } of plan.create.toReversed()) {
    parentId = addPlace(tx, { name, parentId, type });
  }
  return parentId;
};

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

/** About a metre: the middle of a town is no more exact. */
const HIT_DIGITS = 5;

export const hitPosition = ({ lat, lng }: GeocodeHit): string =>
  positionText(
    Number(lat.toFixed(HIT_DIGITS)),
    Number(lng.toFixed(HIT_DIGITS))
  );

const isSameSpot = (text: string, hit: GeocodeHit): boolean => {
  const read = parsePosition(text);
  return (
    read.ok &&
    read.value !== null &&
    Math.abs(read.value.lat - hit.lat) < SAME_SPOT &&
    Math.abs(read.value.lng - hit.lng) < SAME_SPOT
  );
};

/** Sorts what the hit says into empty fields and ones that say otherwise. */
export const compareHit = (
  snapshot: TreeSnapshot,
  hit: GeocodeHit,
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
  if (holds.position.trim() === "") {
    empty.push("position");
  } else if (!isSameSpot(holds.position, hit)) {
    differs.push("position");
  }
  return { differs, empty };
};
