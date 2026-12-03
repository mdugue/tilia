import type { TreeSnapshot } from "@urahn/core";

import { fact, searchEntry } from "../../lib/search";
import type { SearchEntry } from "../../lib/search";
import { remarkReader } from "../../lib/search-texts";

/**
 * What the places register is searched by: the name of a place, its
 * historical and foreign names, and the notes and findings on it.
 */
export const buildPlaceSearchIndex = (
  snapshot: TreeSnapshot
): SearchEntry[] => {
  const remarksOf = remarkReader(snapshot);
  return [...snapshot.places.values()].map((place) =>
    searchEntry({
      id: place.id,
      names: [
        ...fact("name", place.name),
        ...(snapshot.placeNamesByPlace.get(place.id) ?? []).flatMap((entry) =>
          fact("name", entry.name)
        ),
      ],
      shownName: place.name,
      texts: remarksOf("place", place.id),
    })
  );
};
