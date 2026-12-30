import { displayName, marriageOf, placeLabel } from "@urahn/core";
import type { TreeSnapshot } from "@urahn/core";

import { partnerSlots } from "../../components/editors/family-label";
import { shortPlaceLabel } from "../../lib/place-path";
import { fact, searchEntry } from "../../lib/search";
import type { SearchEntry } from "../../lib/search";
import { eventFact, personNames, remarkReader } from "../../lib/search-texts";

/**
 * What the families register is searched by: every name of both partners,
 * the events of the family, its children, and the notes and findings on
 * the family and its events.
 */
export const buildFamilySearchIndex = (
  snapshot: TreeSnapshot
): SearchEntry[] => {
  const remarksOf = remarkReader(snapshot);
  return [...snapshot.families.keys()].map((familyId) => {
    const partnerIds = partnerSlots(snapshot, familyId).filter(
      (personId) => personId !== null
    );
    // The marriage has its own columns. Its place is named there without what
    // it lies in, so that is a text the row does not show.
    const marriage = marriageOf(snapshot, familyId);
    const facts = fact(
      "event",
      placeLabel(snapshot, marriage?.placeId, 2),
      marriage?.id
    );
    const remarks = [...remarksOf("family", familyId)];
    for (const event of snapshot.eventsByFamily.get(familyId) ?? []) {
      facts.push(...eventFact(snapshot, event, event.id !== marriage?.id));
      remarks.push(...remarksOf("event", event.id));
    }
    for (const child of snapshot.childrenByFamily.get(familyId) ?? []) {
      facts.push(...fact("child", displayName(snapshot, child.childId)));
      remarks.push(...remarksOf("family_child", child.id));
    }
    return searchEntry({
      id: familyId,
      names: partnerIds.flatMap((personId) => personNames(snapshot, personId)),
      shown: shortPlaceLabel(snapshot, marriage?.placeId),
      shownName: partnerIds
        .map((personId) => displayName(snapshot, personId))
        .join(" "),
      texts: [...facts, ...remarks],
    });
  });
};
