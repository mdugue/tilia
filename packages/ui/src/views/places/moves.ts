import { parentsOf, placeChain } from "@urahn/core";
import type { Place, TreeSnapshot } from "@urahn/core";

import { settlementOf } from "../../components/map/geo";
import { eventPersonIds } from "../sources/record-ref";
import { staysOf } from "../tree-map/lives";
import { eventsAtPlace, placeWithDescendants } from "./tree";

/** Everybody who came from one place, or went to it. */
export interface PlaceMove {
  placeId: string;
  personIds: string[];
  from: number;
  to: number;
}

export interface PlaceMoves {
  came: PlaceMove[];
  went: PlaceMove[];
}

const note = (
  moves: Map<string, PlaceMove>,
  placeId: string,
  personId: string,
  year: number
): void => {
  const known = moves.get(placeId);
  if (!known) {
    moves.set(placeId, {
      from: year,
      personIds: [personId],
      placeId,
      to: year,
    });
    return;
  }
  known.from = Math.min(known.from, year);
  known.to = Math.max(known.to, year);
  // Persons are gone through one after another: a repeat is the last one.
  if (known.personIds.at(-1) !== personId) {
    known.personIds.push(personId);
  }
};

const mostFirst = (moves: Map<string, PlaceMove>): PlaceMove[] =>
  [...moves.values()].toSorted(
    (a, b) => b.personIds.length - a.personIds.length || a.from - b.from
  );

/** Who has an event at the place, and the parents of who was born there. */
const personsAt = (snapshot: TreeSnapshot, placeId: string): Set<string> => {
  const persons = new Set<string>();
  for (const { event } of eventsAtPlace(snapshot, placeId)) {
    for (const personId of eventPersonIds(snapshot, event)) {
      persons.add(personId);
      if (event.type === "birth") {
        for (const { parentId } of parentsOf(snapshot, personId)) {
          persons.add(parentId);
        }
      }
    }
  }
  return persons;
};

/**
 * From where persons came to a place and where they went from it: whoever
 * is recorded here and before or after that somewhere else. The year is
 * that of the record at the place they moved to.
 */
export const movesOf = (snapshot: TreeSnapshot, place: Place): PlaceMoves => {
  const inside = new Set(placeWithDescendants(snapshot, place.id));
  // "Sachsen" says nothing about whether somebody was in Leipzig or not.
  const around = new Set(
    [...placeChain(snapshot, place.id)]
      .map(({ id }) => id)
      .filter((id) => !inside.has(id))
  );
  const came = new Map<string, PlaceMove>();
  const went = new Map<string, PlaceMove>();
  for (const personId of personsAt(snapshot, place.id)) {
    const stays = staysOf(snapshot, personId).filter(
      (stay) => !around.has(stay.placeId)
    );
    for (const [index, { placeId, year }] of stays.entries()) {
      const before = stays[index - 1];
      if (!before) {
        continue;
      }
      const wasHere = inside.has(before.placeId);
      const isHere = inside.has(placeId);
      const at = Math.floor(year);
      if (isHere && !wasHere) {
        note(came, settlementOf(snapshot, before.placeId), personId, at);
      } else if (wasHere && !isHere) {
        note(went, settlementOf(snapshot, placeId), personId, at);
      }
    }
  }
  return { came: mostFirst(came), went: mostFirst(went) };
};
