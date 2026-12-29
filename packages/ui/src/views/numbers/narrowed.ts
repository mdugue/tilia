import type { TreeSnapshot } from "@urahn/core";

const only = <Value>(
  all: ReadonlyMap<string, Value>,
  keep: (key: string) => boolean
): Map<string, Value> => new Map([...all].filter(([key]) => keep(key)));

/**
 * The tree as if it held these persons alone, with the families they are
 * in: for counting them the way everybody is counted. Their events, names
 * and places stay as they are.
 */
export const narrowedTo = (
  snapshot: TreeSnapshot,
  personIds: ReadonlySet<string>
): TreeSnapshot => {
  const known = (id: string | null): boolean =>
    id !== null && personIds.has(id);
  const childrenByFamily = new Map(
    [...snapshot.childrenByFamily].map(([id, links]) => [
      id,
      links.filter(({ childId }) => known(childId)),
    ])
  );
  // The family of somebody counted keeps both partners: it is one family.
  const isKept = (familyId: string): boolean =>
    (snapshot.partnersByFamily.get(familyId) ?? []).some(({ personId }) =>
      known(personId)
    );
  return {
    ...snapshot,
    childrenByFamily: only(childrenByFamily, isKept),
    families: only(snapshot.families, isKept),
    familiesByChild: only(snapshot.familiesByChild, known),
    familiesByPartner: only(snapshot.familiesByPartner, known),
    partnersByFamily: only(snapshot.partnersByFamily, isKept),
    persons: only(snapshot.persons, known),
  };
};
