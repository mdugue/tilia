import {
  birthOf,
  deathOf,
  displayName,
  eventsOfPerson,
  placeLabel,
  referenceNumbersOf,
} from "@urahn/core";
import type { TreeSnapshot } from "@urahn/core";

import { fact, searchEntry } from "../../lib/search";
import type { SearchEntry, SearchText } from "../../lib/search";
import { eventFact, personNames, remarkReader } from "../../lib/search-texts";

/**
 * What the persons register is searched by: the names of every person and
 * the texts recorded for them, in their events, notes and findings. Built
 * for the first search of a snapshot, not with the rows: it holds a search
 * key of every text.
 */
export const buildPersonSearchIndex = (
  snapshot: TreeSnapshot
): SearchEntry[] => {
  const remarksOf = remarkReader(snapshot);
  return [...snapshot.persons.keys()].map((personId) => {
    // Birth and death have their own columns, place included.
    const birth = birthOf(snapshot, personId);
    const death = deathOf(snapshot, personId);
    const facts: SearchText[] = [];
    const remarks = [...remarksOf("person", personId)];
    for (const name of snapshot.namesByPerson.get(personId) ?? []) {
      remarks.push(...remarksOf("name", name.id));
    }
    // Family events included: a marriage is an event of both partners.
    for (const { event, role } of eventsOfPerson(snapshot, personId)) {
      if (role === "principal") {
        const inColumn = event.id === birth?.id || event.id === death?.id;
        facts.push(...eventFact(snapshot, event, !inColumn));
        remarks.push(...remarksOf("event", event.id));
      }
    }
    for (const { value } of referenceNumbersOf(snapshot, personId)) {
      facts.push(...fact("number", value));
    }
    return searchEntry({
      id: personId,
      names: personNames(snapshot, personId),
      shown: [birth, death]
        .map((event) => placeLabel(snapshot, event?.placeId, 1))
        .join(" "),
      shownName: displayName(snapshot, personId),
      texts: [...facts, ...remarks],
    });
  });
};
