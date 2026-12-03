import type { TreeSnapshot } from "@urahn/core";

import { searchKey } from "../../lib/search";
import type { SearchEntry } from "../../lib/search";
import { fact, ORIGIN, remarkReader } from "../../lib/search-texts";

/**
 * What the places register is searched by: the name of a place, its
 * historical and foreign names, and the notes and findings on it.
 */
export const buildPlaceSearchIndex = (
  snapshot: TreeSnapshot
): SearchEntry[] => {
  const remarksOf = remarkReader(snapshot);
  return [...snapshot.places.values()].map((place): SearchEntry => {
    const names = [
      ...fact(ORIGIN.name, place.name),
      ...(snapshot.placeNamesByPlace.get(place.id) ?? []).flatMap((entry) =>
        fact(ORIGIN.name, entry.name)
      ),
    ];
    return {
      id: place.id,
      nameKey: searchKey(names.map((name) => name.text).join(" ")),
      names,
      shownKey: "",
      shownNameKey: searchKey(place.name),
      texts: remarksOf("place", place.id),
    };
  });
};
