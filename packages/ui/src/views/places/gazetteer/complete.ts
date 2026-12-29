import {
  addPlace,
  eventsOfPerson,
  kilometres,
  LOCALES,
  placeChain,
  places,
  plainName,
} from "@urahn/core";
import type { Locale, Place, TreeSnapshot, Tx } from "@urahn/core";

import { languageOfCountry } from "../../../components/map/geocode";
import type {
  GeocodeLevel,
  GeocodeName,
} from "../../../components/map/geocode";
import { INSIDE_SETTLEMENT } from "../../../lib/place-path";
import { eventPersonIds } from "../../sources/record-ref";
import { addNames, compareHit, missingNames, planParent } from "../lookup";
import { positionText } from "../position";
import type { Position } from "../position";
import { placeWithDescendants } from "../tree";
import { countryNames } from "./directory";
import type { DirectoryPlace } from "./directory";

/*
 * "Orte ergänzen": which places of the tree lack something, what the place
 * directory knows of them, and which find is certain enough to be ticked
 * from the start. How near a find lies to the family's other places sorts
 * the finds and can take a tick away, but never sets one: "Freiburg" is not
 * Freiberg because the family came from Saxony.
 */

type Known = ReadonlyMap<string, readonly DirectoryPlace[]>;

/** A place of the directory a place of the tree may be. */
export interface Candidate {
  /** Tells the finds of one place apart. */
  key: string;
  found: DirectoryPlace;
  /** What it lies in, innermost first, in the language of the app. */
  levels: readonly GeocodeLevel[];
}

export interface Completion {
  place: Place;
  /** The likeliest first; none when the directory does not know the name. */
  candidates: readonly Candidate[];
  /** Whether the first one can be taken without a choice. */
  certain: boolean;
}

/** Nearer than that, two finds of one name are the same place. */
const SAME_KM = 5;
/** Coordinates that were entered may be that far off the middle of a place. */
const OWN_KM = 25;
/** A find farther from the family's other places waits for a yes. */
const FAR_KM = 300;
/** Hamlets and mills share their names, so a small one waits sooner. */
const FAR_KM_SMALL = 100;
/** Fewer than 1,000 live there, or nobody counted. */
const SMALL = 10;
/** A city so large (131,000) that its name alone means it … */
const LARGE = 17;
/** … as long as every other of the name is 32 times smaller. */
const APART = 5;

/** What the directory can fill of a place that does not say it. */
const lacks = (place: Place): boolean => {
  if (
    place.type === "building" ||
    place.type === "country" ||
    place.type === "county" ||
    place.type === "region"
  ) {
    return false;
  }
  const isUnplaced = place.type !== "state" && place.lat === null;
  return isUnplaced || place.parentId === null || place.type === "other";
};

export const incompletePlaces = (snapshot: TreeSnapshot): Place[] =>
  [...snapshot.places.values()].filter(lacks);

/** One way to read a name: `name`, lying in one of `within` if that is said. */
interface Reading {
  name: string;
  within: readonly string[];
}

const BRACKET = /^(?<front>[^(]+)\((?<inside>[^)]+)\)$/u;
const SPLIT = /^(?<front>[^\s-]+)[\s-]+(?<rest>.+)$/u;

/**
 * The ways to read a name, the plainest first: "Freital (Hainsberg)" and
 * "Dresden-Löbtau" are Hainsberg in Freital and Löbtau in Dresden, unless
 * there is a place of the whole name.
 */
const readingsOf = (name: string): Reading[] => {
  const readings: Reading[] = [{ name: plainName(name), within: [] }];
  const add = (inner: string, outer: readonly string[]) => {
    readings.push({
      name: plainName(inner),
      within: outer.map(plainName).filter(Boolean),
    });
  };
  const bracket = BRACKET.exec(name)?.groups;
  if (bracket) {
    const { front = "", inside = "" } = bracket;
    add(inside, [front]);
    add(front, [inside]);
  }
  const [first = "", ...outer] = name.split(",");
  if (outer.length > 0) {
    add(first, outer);
  }
  const split = SPLIT.exec(name)?.groups;
  if (split) {
    add(split.rest ?? "", [split.front ?? ""]);
  }
  return readings.filter((reading) => reading.name !== "");
};

const readingsOfPlace = (snapshot: TreeSnapshot, place: Place): Reading[] => [
  ...readingsOf(place.name),
  ...(snapshot.placeNamesByPlace.get(place.id) ?? []).flatMap(({ name }) =>
    readingsOf(name).slice(0, 1)
  ),
];

/** What the directory has to be asked for. */
export const namesToAsk = (snapshot: TreeSnapshot): string[] => [
  ...new Set(
    incompletePlaces(snapshot).flatMap((place) =>
      readingsOfPlace(snapshot, place).map(({ name }) => name)
    )
  ),
];

const countries = new Map<string, string[]>();
const namesOfCountry = (code: string): string[] => {
  const names = countries.get(code) ?? countryNames(code);
  countries.set(code, names);
  return names;
};

const levelsOf = (found: DirectoryPlace, locale: Locale): GeocodeLevel[] => {
  if (found.type === "country") {
    return [];
  }
  const said = LOCALES.indexOf(locale);
  const levels: GeocodeLevel[] = [];
  if (found.town !== "") {
    levels.push({
      name: found.town,
      type: found.type === "district" ? "city" : "municipality",
    });
  }
  if (found.county !== "" && found.county !== found.name) {
    levels.push({ name: found.county, type: "county" });
  }
  const { state } = found;
  // Berlin and Hamburg are states of their own.
  const isCityState =
    found.country === "DE" &&
    (state[0] === found.name || state[0] === found.town);
  if (found.type !== "state" && state.length > 0 && !isCityState) {
    levels.push({
      also: state,
      name: state[said] ?? state[0] ?? "",
      type: "state",
    });
  }
  const country = namesOfCountry(found.country);
  levels.push({ also: country, name: country[said] ?? "", type: "country" });
  return levels;
};

/** All names of what a find lies in, and of the words of its county. */
const aroundFind = (found: DirectoryPlace): ReadonlySet<string> =>
  new Set(
    [
      found.town,
      found.county,
      ...found.county.split(" "),
      ...found.state,
      ...namesOfCountry(found.country),
    ]
      .map(plainName)
      .filter(Boolean)
  );

/** The finds of the first reading the directory knows. */
const findsOf = (
  readings: readonly Reading[],
  known: Known
): readonly DirectoryPlace[] => {
  for (const { name, within } of readings) {
    const finds = (known.get(name) ?? []).filter((found) => {
      const around = within.length > 0 ? aroundFind(found) : null;
      return !around || within.some((outer) => around.has(outer));
    });
    if (finds.length > 0) {
      return finds;
    }
  }
  return [];
};

const isArea = (found: DirectoryPlace): boolean => found.position === null;

/** Whether a place of the tree is a state or a country, or a town in one. */
const ofItsKind = (
  snapshot: TreeSnapshot,
  place: Place,
  finds: readonly DirectoryPlace[]
): readonly DirectoryPlace[] => {
  const areas = finds.filter(isArea);
  const rest = finds.filter((found) => !isArea(found));
  if (place.type === "state") {
    return areas.filter(({ type }) => type === "state");
  }
  if (place.type !== "other" || areas.length === 0) {
    const alike = rest.filter(
      ({ type }) => type === place.type || type === "other"
    );
    return place.type === "other" || alike.length === 0 ? rest : alike;
  }
  // "Berlin" and "Zürich" mean the city, not the state around it.
  const meant = areas.filter(
    (area) =>
      area.type === "country" ||
      !rest.some(
        (found) =>
          found.type === "city" &&
          area.country === found.country &&
          area.name === found.state[0] &&
          area.name === found.name
      )
  );
  const holdsOnly =
    (snapshot.placeChildren.get(place.id) ?? []).length > 0 &&
    (snapshot.eventsByPlace.get(place.id) ?? []).length === 0;
  if (meant.length === 0) {
    return rest;
  }
  return holdsOnly || rest.length === 0 ? meant : [...meant, ...rest];
};

/** One of several finds that are the same place, the largest. */
const withoutTwins = (finds: readonly DirectoryPlace[]): DirectoryPlace[] => {
  const kept: DirectoryPlace[] = [];
  for (const found of finds.toSorted((a, b) => b.size - a.size)) {
    const { position } = found;
    const isTwin =
      position !== null &&
      kept.some(
        (other) =>
          other.position !== null &&
          other.name === found.name &&
          kilometres(other.position, position) < SAME_KM
      );
    if (!isTwin) {
      kept.push(found);
    }
  }
  return kept;
};

/** How many of the places around `place` a find lies in as well. */
const sharedAround = (
  outer: readonly Place[],
  found: DirectoryPlace
): number => {
  const around = aroundFind(found);
  return outer.filter(({ name }) => around.has(plainName(name))).length;
};

const medianKm = (
  position: Position,
  anchors: readonly Position[]
): number | null => {
  const ways = anchors
    .map((anchor) => kilometres(position, anchor))
    .toSorted((a, b) => a - b);
  return ways[Math.floor(ways.length / 2)] ?? null;
};

const positionOfPlace = ({ lat, lng }: Place): Position | null =>
  lat === null || lng === null ? null : { lat, lng };

interface Judged {
  finds: readonly DirectoryPlace[];
  /** Nothing speaks against the first but where the family lived. */
  certain: boolean;
  /** Its name alone means it, wherever the family lived. */
  isLarge: boolean;
}

/** "Böhmen" holds towns, so it is not the village once called alike. */
const isTooSmall = (
  snapshot: TreeSnapshot,
  place: Place,
  found: DirectoryPlace | undefined
): boolean =>
  found !== undefined &&
  !isArea(found) &&
  found.type !== "city" &&
  (snapshot.placeChildren.get(place.id) ?? []).some(
    ({ type }) => !INSIDE_SETTLEMENT.has(type)
  );

/** What can be said of a place without the places of the family. */
const judge = (snapshot: TreeSnapshot, place: Place, known: Known): Judged => {
  const own = positionOfPlace(place);
  const finds = withoutTwins(
    ofItsKind(snapshot, place, findsOf(readingsOfPlace(snapshot, place), known))
  );
  if (own) {
    const near = finds
      .flatMap((found) =>
        found.position ? [{ found, km: kilometres(own, found.position) }] : []
      )
      .filter(({ km }) => km < OWN_KM)
      .toSorted((a, b) => a.km - b.km);
    return {
      certain: near.length > 0,
      finds: near.map(({ found }) => found),
      isLarge: true,
    };
  }
  const outer = placeChain(snapshot, place.id).slice(1);
  const shared = finds.map((found) => sharedAround(outer, found));
  const most = Math.max(0, ...shared);
  const best = finds.filter((_, index) => shared[index] === most);
  const [first, second] = best;
  const isLarge =
    first !== undefined &&
    !best.some(isArea) &&
    first.size >= LARGE &&
    first.size - (second?.size ?? 0) >= APART;
  const isKnown = best.length === 1 || isLarge;
  const isPlaced = outer.length === 0 || most > 0;
  return {
    certain: isKnown && isPlaced && !isTooSmall(snapshot, place, first),
    finds: best,
    isLarge: isLarge || most > 0 || (first !== undefined && isArea(first)),
  };
};

/** Where else the persons of a place were, as far as that is known. */
const anchorsOf = (
  snapshot: TreeSnapshot,
  positions: ReadonlyMap<string, Position>
) => {
  const byPerson = new Map<string, ReadonlySet<string>>();
  const placesOf = (personId: string): ReadonlySet<string> => {
    const ids =
      byPerson.get(personId) ??
      new Set(
        eventsOfPerson(snapshot, personId).flatMap(({ event }) =>
          event.placeId ? [event.placeId] : []
        )
      );
    byPerson.set(personId, ids);
    return ids;
  };
  return (placeId: string): Position[] => {
    const ids = new Set<string>();
    for (const event of snapshot.eventsByPlace.get(placeId) ?? []) {
      for (const personId of eventPersonIds(snapshot, event)) {
        for (const id of placesOf(personId)) {
          ids.add(id);
        }
      }
    }
    ids.delete(placeId);
    return [...ids].flatMap((id) => positions.get(id) ?? []);
  };
};

const candidateOf = (found: DirectoryPlace, locale: Locale): Candidate => ({
  found,
  key: [
    found.type,
    found.country,
    found.name,
    found.position?.lat,
    found.position?.lng,
  ].join(":"),
  levels: levelsOf(found, locale),
});

/** Whether the find says something the place does not. */
const addsTo = (place: Place, found: DirectoryPlace): boolean =>
  (place.type === "other" && found.type !== "other") ||
  (place.parentId === null && found.type !== "country") ||
  (place.lat === null && found.position !== null);

/**
 * What can be completed: the certain ones first, then those with a choice,
 * then those the directory does not know.
 */
export const completionsOf = (
  snapshot: TreeSnapshot,
  known: Known,
  locale: Locale
): Completion[] => {
  const judged = incompletePlaces(snapshot).map((place) => ({
    ...judge(snapshot, place, known),
    place,
  }));
  const positions = new Map<string, Position>();
  for (const place of snapshot.places.values()) {
    const position = positionOfPlace(place);
    if (position) {
      positions.set(place.id, position);
    }
  }
  for (const { certain, finds, place } of judged) {
    const position = finds[0]?.position;
    if (certain && position && !positions.has(place.id)) {
      positions.set(place.id, position);
    }
  }
  const anchors = anchorsOf(snapshot, positions);
  const completions = judged.flatMap(
    ({ certain, finds, isLarge, place }): Completion[] => {
      if (finds.length === 0) {
        // One with coordinates and a parent does not need the directory.
        return place.lat === null && place.type !== "state"
          ? [{ candidates: [], certain: false, place }]
          : [];
      }
      if (certain && finds[0] && !addsTo(place, finds[0])) {
        return [];
      }
      const around = isLarge && certain ? [] : anchors(place.id);
      const ways = new Map(
        finds.map((found) => [
          found,
          found.position ? medianKm(found.position, around) : null,
        ])
      );
      const wayTo = (found: DirectoryPlace): number =>
        ways.get(found) ?? Number.MAX_SAFE_INTEGER;
      const sorted = finds.toSorted(
        (a, b) => wayTo(a) - wayTo(b) || b.size - a.size
      );
      const [first] = sorted;
      const isFar =
        first !== undefined &&
        (ways.get(first) ?? 0) > (first.size < SMALL ? FAR_KM_SMALL : FAR_KM);
      return [
        {
          candidates: sorted.map((found) => candidateOf(found, locale)),
          certain: certain && !isFar,
          place,
        },
      ];
    }
  );
  const rank = ({ candidates, certain }: Completion): number => {
    if (certain) {
      return 0;
    }
    return candidates.length > 0 ? 1 : 2;
  };
  return completions.toSorted((a, b) => rank(a) - rank(b));
};

const officialName = ({ country, name, type }: DirectoryPlace): GeocodeName[] =>
  type === "state" || type === "country"
    ? []
    : [{ language: languageOfCountry(country), name }];

export interface Chosen {
  place: Place;
  candidate: Candidate;
}

/**
 * Fills what the places do not say, in one step to undo. States and
 * countries the tree lacks are made once for all of them. A place keeps its
 * name; the one it has today is added.
 */
export const completePlaces = (
  tx: Tx,
  snapshot: TreeSnapshot,
  chosen: readonly Chosen[]
): void => {
  const made = new Map<string, string>();
  /** What was given a place in this step, on top of the snapshot. */
  const parents = new Map<string, string | null>();
  const liesIn = (id: string, outer: string): boolean => {
    const seen = new Set<string>();
    let at: string | null = id;
    while (at !== null && !seen.has(at)) {
      if (at === outer) {
        return true;
      }
      seen.add(at);
      at = parents.get(at) ?? snapshot.places.get(at)?.parentId ?? null;
    }
    return false;
  };
  for (const { candidate, place } of chosen) {
    const { found, levels } = candidate;
    const facts = {
      lat: found.position?.lat ?? null,
      levels: [...levels],
      lng: found.position?.lng ?? null,
      type: found.type,
    };
    const plan =
      place.parentId === null
        ? planParent(snapshot, facts, placeWithDescendants(snapshot, place.id))
        : null;
    const { empty } = compareHit(snapshot, facts, plan, {
      parentId: place.parentId,
      position: positionText(place.lat, place.lng),
      type: place.type,
    });
    let { parentId }: { parentId: string | null } = place;
    if (plan && empty.includes("parentId")) {
      ({ parentId } = plan);
      // From the country inwards; each level only once in this step.
      for (const level of plan.create.toReversed()) {
        const key = [parentId, level.type, plainName(level.name)].join("|");
        const id: string =
          made.get(key) ??
          addPlace(tx, {
            name: level.name,
            parentId,
            type: level.type,
            ...(level.name === found.town ? found.townPosition : {}),
          });
        made.set(key, id);
        parentId = id;
      }
      if (parentId !== null && liesIn(parentId, place.id)) {
        parentId = null;
      }
      parents.set(place.id, parentId);
    }
    tx.update(places, place.id, {
      parentId,
      ...(empty.includes("position") ? found.position : {}),
      ...(empty.includes("type") ? { type: found.type } : {}),
    });
    addNames(
      tx,
      place.id,
      missingNames(officialName(found), [
        place.name,
        ...(snapshot.placeNamesByPlace.get(place.id) ?? []).map(
          ({ name }) => name
        ),
      ])
    );
  }
};
