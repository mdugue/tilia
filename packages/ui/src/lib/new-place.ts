import { addPlace, placeChain, placeLabel, plainName } from "@urahn/core";
import type { Place, PlaceType, TreeSnapshot, Tx } from "@urahn/core";

/**
 * A place typed into a place field that the tree does not have yet:
 * "Neustadt, Bayern" is Neustadt, made inside the Bayern the tree already
 * knows. Levels the tree does not know are made too, as an import makes
 * them from a GEDCOM `PLAC` line.
 */
export interface NewPlace {
  /** The levels to make, innermost first ("Neustadt"). */
  names: string[];
  /** The known place they are made in, if any. */
  parentId: string | null;
  /** The name of the place that is chosen, the innermost level. */
  name: string;
  /** Where it lies, as its label goes on after the name; null for nowhere. */
  within: string | null;
}

const keyOf = (name: string): string => name.trim().toLocaleLowerCase();

/** Whether the chain of `place` starts with the names of `levels`. */
const startsWith = (
  chain: readonly Place[],
  levels: readonly string[]
): boolean =>
  levels.every((level, index) => {
    const place = chain[index];
    return place !== undefined && keyOf(place.name) === keyOf(level);
  });

/**
 * The known place a tail of `levels` names: the one whose own chain is the
 * shortest, so "Bayern" is the state and not a street called Bayern in a
 * village of it.
 */
const knownPlace = (
  snapshot: TreeSnapshot,
  levels: readonly string[]
): Place | undefined => {
  const [first] = levels;
  if (first === undefined) {
    return undefined;
  }
  let best: { place: Place; depth: number; label: string } | undefined;
  for (const place of snapshot.places.values()) {
    if (keyOf(place.name) !== keyOf(first)) {
      continue;
    }
    const chain = placeChain(snapshot, place.id);
    if (!startsWith(chain, levels)) {
      continue;
    }
    const label = placeLabel(snapshot, place.id);
    const isBetter =
      !best ||
      chain.length < best.depth ||
      (chain.length === best.depth && label.localeCompare(best.label) < 0);
    if (isBetter) {
      best = { depth: chain.length, label, place };
    }
  }
  return best?.place;
};

/** What typing `text` into a place field would make; null for nothing. */
export const newPlaceOf = (
  snapshot: TreeSnapshot,
  text: string
): NewPlace | null => {
  const levels = text
    .split(",")
    .map((part) => part.trim())
    .filter((part) => part !== "");
  if (levels.length === 0) {
    return null;
  }
  const [name = "", ...outer] = levels;
  for (let start = 1; start < levels.length; start += 1) {
    const parent = knownPlace(snapshot, levels.slice(start));
    if (parent) {
      return {
        name,
        names: levels.slice(0, start),
        parentId: parent.id,
        within: [
          ...levels.slice(1, start),
          placeLabel(snapshot, parent.id),
        ].join(", "),
      };
    }
  }
  return {
    name,
    names: levels,
    parentId: null,
    within: outer.length > 0 ? outer.join(", ") : null,
  };
};

/**
 * Makes `levels` (innermost first) inside the place `within`; returns the
 * innermost, or `within` when there is nothing to make. What is in `made`
 * already is used again, for several places filled in one step.
 */
export const addLevels = (
  tx: Tx,
  levels: readonly {
    name: string;
    type: PlaceType;
    position?: { lat: number; lng: number };
  }[],
  within: string | null,
  made = new Map<string, string>()
): string | null => {
  let parentId = within;
  for (const { name, position, type } of levels.toReversed()) {
    const key = [parentId, type, plainName(name)].join("|");
    const id: string =
      made.get(key) ?? addPlace(tx, { name, parentId, type, ...position });
    made.set(key, id);
    parentId = id;
  }
  return parentId;
};

/** Makes the places of `plan`; returns the innermost. */
export const addNewPlace = (tx: Tx, plan: NewPlace): string => {
  const parentId = addLevels(
    tx,
    plan.names.map((name) => ({ name, type: "other" })),
    plan.parentId
  );
  if (parentId === null) {
    throw new Error("A new place needs at least one name");
  }
  return parentId;
};
