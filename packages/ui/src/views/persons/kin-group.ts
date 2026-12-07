import { META_KEYS } from "@urahn/core";
import type { TreeSnapshot } from "@urahn/core";

/**
 * How a person belongs to the home person's tree: related by descent
 * (`blood`), through a marriage somewhere in it (`inLaw`), or not at all
 * (`outside`: godparents, neighbours, friends who stand alone).
 */
export const KIN_GROUPS = ["blood", "inLaw", "outside"] as const;
export type KinGroup = (typeof KIN_GROUPS)[number];

const parentsOf = (snapshot: TreeSnapshot, personId: string): string[] =>
  (snapshot.familiesByChild.get(personId) ?? []).flatMap((link) =>
    (snapshot.partnersByFamily.get(link.familyId) ?? []).flatMap((partner) =>
      partner.personId ? [partner.personId] : []
    )
  );

const childrenOf = (snapshot: TreeSnapshot, personId: string): string[] =>
  (snapshot.familiesByPartner.get(personId) ?? []).flatMap((familyId) =>
    (snapshot.childrenByFamily.get(familyId) ?? []).map(
      (child) => child.childId
    )
  );

const partnersOf = (snapshot: TreeSnapshot, personId: string): string[] =>
  (snapshot.familiesByPartner.get(personId) ?? []).flatMap((familyId) =>
    (snapshot.partnersByFamily.get(familyId) ?? []).flatMap((partner) =>
      partner.personId ? [partner.personId] : []
    )
  );

/** Everyone reached from `start` by `step`, `start` included. */
const reach = (
  start: Iterable<string>,
  step: (personId: string) => string[]
): Set<string> => {
  const seen = new Set<string>(start);
  const queue = [...seen];
  // The loop also visits what is queued while it runs.
  for (const personId of queue) {
    for (const other of step(personId)) {
      if (!seen.has(other)) {
        seen.add(other);
        queue.push(other);
      }
    }
  }
  return seen;
};

/**
 * The kin group of every person, seen from the home person. Without a home
 * person only `outside` can be told: whoever has no family link at all.
 */
export const kinGroupsOf = (
  snapshot: TreeSnapshot
): ReadonlyMap<string, KinGroup> => {
  const groups = new Map<string, KinGroup>();
  const homeId = snapshot.meta.get(META_KEYS.homePersonId);
  if (!(homeId && snapshot.persons.has(homeId))) {
    for (const personId of snapshot.persons.keys()) {
      const linked =
        (snapshot.familiesByChild.get(personId)?.length ?? 0) > 0 ||
        (snapshot.familiesByPartner.get(personId)?.length ?? 0) > 0;
      if (!linked) {
        groups.set(personId, "outside");
      }
    }
    return groups;
  }
  const ancestors = reach([homeId], (id) => parentsOf(snapshot, id));
  const blood = reach(ancestors, (id) => childrenOf(snapshot, id));
  const tree = reach([homeId], (id) => [
    ...parentsOf(snapshot, id),
    ...childrenOf(snapshot, id),
    ...partnersOf(snapshot, id),
  ]);
  for (const personId of snapshot.persons.keys()) {
    if (blood.has(personId)) {
      groups.set(personId, "blood");
    } else {
      groups.set(personId, tree.has(personId) ? "inLaw" : "outside");
    }
  }
  return groups;
};
