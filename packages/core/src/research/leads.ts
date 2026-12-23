import { spanOfEvent } from "../sanity/context";
import { isCloselyDated, isUnknownName, yearRangeOf } from "../sanity/likeness";
import type { Sex } from "../schema/people";
import { isTreatedAsLiving } from "../snapshot/living";
import {
  birthOf,
  comparableSex,
  deathOf,
  parentsOf,
  relativesOf,
  siblingsOf,
} from "../snapshot/selectors";
import type { LifeEvent, TreeSnapshot } from "../snapshot/types";
import { researchPersonOf } from "./brief";

/** A person a search is worth starting for: a parent is missing. */
export interface ResearchLead {
  personId: string;
  /** The parent the tree has, by sex; `null` where both are missing. */
  knownParent: Sex | null;
  /** Dated relatives, those that can be compared with an entry. */
  relativeCount: number;
}

/** A lead with what tells the person from a namesake, counted. */
interface RankedLead extends ResearchLead {
  clues: number;
}

/** More relatives than these do not make a person easier to recognise. */
const ENOUGH_RELATIVES = 3;
/** With fewer clues a search finds namesakes, not the person. */
const FEWEST_CLUES = 2;

const yearsOf = (event: LifeEvent | undefined) =>
  event ? yearRangeOf(spanOfEvent(event)) : null;

const leadOf = (
  snapshot: TreeSnapshot,
  personId: string,
  todayJdn: number | undefined
): RankedLead | null => {
  const parents = new Set(
    parentsOf(snapshot, personId).map(({ parentId }) => parentId)
  );
  const isOpen = snapshot.persons.get(personId)?.isPrivate === false;
  if (
    parents.size > 1 ||
    !isOpen ||
    isTreatedAsLiving(snapshot, personId, todayJdn)
  ) {
    return null;
  }
  const person = researchPersonOf(snapshot, personId);
  if (isUnknownName(person.surname) || isUnknownName(person.given)) {
    return null;
  }
  const hasBirthYear = isCloselyDated(yearsOf(birthOf(snapshot, personId)));
  const hasDeathYear = isCloselyDated(yearsOf(deathOf(snapshot, personId)));
  if (!(hasBirthYear || hasDeathYear)) {
    return null;
  }
  const relatives = new Set([
    ...relativesOf(snapshot, personId).map(([, id]) => id),
    ...siblingsOf(snapshot, personId),
  ]);
  const relativeCount = [...relatives].filter(
    (id) =>
      snapshot.persons.get(id)?.isPrivate === false &&
      (yearsOf(birthOf(snapshot, id)) ?? yearsOf(deathOf(snapshot, id)))
  ).length;
  const facts = [
    hasBirthYear,
    person.birth.place !== null,
    hasDeathYear,
    person.death.place !== null,
  ].filter(Boolean).length;
  const clues = facts + Math.min(relativeCount, ENOUGH_RELATIVES);
  const [parentId] = parents;
  return clues < FEWEST_CLUES
    ? null
    : {
        clues,
        knownParent: parentId ? comparableSex(snapshot, parentId) : null,
        personId,
        relativeCount,
      };
};

/** Those easiest to recognise first, then those with more to gain. */
const byPromise = (a: RankedLead, b: RankedLead): number =>
  b.clues - a.clues ||
  Number(a.knownParent !== null) - Number(b.knownParent !== null) ||
  b.relativeCount - a.relativeCount;

/**
 * The persons a search for relatives is worth starting for, the most
 * promising first. It reads only the tree: whether a source knows the
 * person at all, nobody can say before asking it. Siblings lack the same
 * parents, so a family stands here once, with the child easiest to find.
 */
export const researchLeadsOf = (
  snapshot: TreeSnapshot,
  todayJdn?: number
): ResearchLead[] => {
  const leads: RankedLead[] = [];
  for (const personId of snapshot.persons.keys()) {
    const lead = leadOf(snapshot, personId, todayJdn);
    if (lead) {
      leads.push(lead);
    }
  }
  const families = new Set<string>();
  return leads.toSorted(byPromise).flatMap(({ clues: _, ...lead }) => {
    const familyId = snapshot.familiesByChild.get(lead.personId)?.[0]?.familyId;
    if (familyId === undefined) {
      return lead;
    }
    const isFirst = !families.has(familyId);
    families.add(familyId);
    return isFirst ? lead : [];
  });
};
