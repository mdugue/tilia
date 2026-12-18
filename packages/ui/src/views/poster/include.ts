import { birthOf, deathOf } from "@urahn/core";
import type { FamilyChild, ParentRelation, TreeSnapshot } from "@urahn/core";

import { degreesFrom } from "./cut";

/**
 * Who else comes onto a poster besides the line of blood, switch by
 * switch: earlier partners, the parents of those who married in, step and
 * foster children, children who died as infants, and persons without a
 * name. The data stays as it is; the poster leaves out what is switched off.
 */
export interface Include {
  /** Partners of earlier unions without children together. */
  formerPartners: boolean;
  /** The forebears of whom married into the family. */
  inLawAncestors: boolean;
  /** Children of a partner only, or taken in for a time. */
  stepChildren: boolean;
  /** Children who died before their first birthday. */
  infants: boolean;
  /** Persons with no name, only "Kind" or "Unbekannt". */
  unnamed: boolean;
}

export type IncludeKey = keyof Include;
export const INCLUDE_KEYS: readonly IncludeKey[] = [
  "formerPartners",
  "inLawAncestors",
  "stepChildren",
  "infants",
  "unnamed",
];

export type IncludeCounts = Record<IncludeKey, number>;

/** Every switch is on: everyone the poster could show. */
export const INCLUDE_ALL: Include = {
  formerPartners: true,
  infants: true,
  inLawAncestors: true,
  stepChildren: true,
  unnamed: true,
};

const NOT_OWN: ReadonlySet<ParentRelation> = new Set([
  "step",
  "foster",
  "guardian",
]);
const DAYS_IN_YEAR = 366;

/** A child of the partners only by marriage or care, not by birth or law. */
const isStepLink = (link: FamilyChild): boolean => {
  const relations = [link.relationToPartner1, link.relationToPartner2].filter(
    (relation): relation is ParentRelation => relation !== null
  );
  return (
    relations.length > 0 && relations.every((relation) => NOT_OWN.has(relation))
  );
};

const diedInfant = (snapshot: TreeSnapshot, personId: string): boolean => {
  const born = birthOf(snapshot, personId)?.dateSortMin;
  const died = deathOf(snapshot, personId)?.dateSortMax;
  return (
    typeof born === "number" &&
    typeof died === "number" &&
    died - born < DAYS_IN_YEAR
  );
};

const isUnnamed = (snapshot: TreeSnapshot, personId: string): boolean =>
  (snapshot.namesByPerson.get(personId) ?? []).every(
    (name) => !name.given?.trim() && !name.surname?.trim()
  );

/**
 * Unions that came before a person's last one and had no children
 * together: the earlier husband of a widow, a short first marriage.
 */
const formerUnions = (snapshot: TreeSnapshot): Set<string> => {
  const former = new Set<string>();
  for (const families of snapshot.familiesByPartner.values()) {
    for (const familyId of families.slice(0, -1)) {
      if ((snapshot.childrenByFamily.get(familyId) ?? []).length === 0) {
        former.add(familyId);
      }
    }
  }
  return former;
};

export interface IncludedTree {
  snapshot: TreeSnapshot;
  /** Who each switch is about in the whole tree, whatever it is set to. */
  members: Record<IncludeKey, ReadonlySet<string>>;
}

/**
 * Who stands on a poster only through earlier unions without children:
 * their partners there, unless they have a union that stays.
 */
const formerPartnersOf = (
  snapshot: TreeSnapshot,
  former: ReadonlySet<string>
): Set<string> => {
  const found = new Set<string>();
  for (const familyId of former) {
    for (const partner of snapshot.partnersByFamily.get(familyId) ?? []) {
      const own = snapshot.familiesByPartner.get(partner.personId) ?? [];
      if (own.every((id) => former.has(id))) {
        found.add(partner.personId);
      }
    }
  }
  return found;
};

/** How many of whom each switch is about stand among `shown`. */
export const countsAmong = (
  members: IncludedTree["members"],
  shown: ReadonlySet<string>
): IncludeCounts => {
  const among = (key: IncludeKey): number => {
    let count = 0;
    for (const id of members[key]) {
      if (shown.has(id)) {
        count += 1;
      }
    }
    return count;
  };
  return {
    formerPartners: among("formerPartners"),
    inLawAncestors: among("inLawAncestors"),
    infants: among("infants"),
    stepChildren: among("stepChildren"),
    unnamed: among("unnamed"),
  };
};

/** Whether a person is a child or a partner in any family of these. */
const linked = (
  id: string,
  byChild: ReadonlyMap<string, readonly unknown[]>,
  byPartner: ReadonlyMap<string, readonly unknown[]>
): boolean =>
  (byChild.get(id) ?? []).length > 0 || (byPartner.get(id) ?? []).length > 0;

export const includeTree = (
  snapshot: TreeSnapshot,
  rootId: string,
  include: Include,
  /** Whose forebears count as in-laws: only around a person, not for all. */
  aroundPerson: boolean
): IncludedTree => {
  const blood = aroundPerson ? degreesFrom(snapshot, rootId) : null;
  const former = formerUnions(snapshot);
  const steps = new Set<string>();
  const infants = new Set<string>();
  const unnamed = new Set<string>();
  for (const [childId, links] of snapshot.familiesByChild) {
    if (links.some(isStepLink)) {
      steps.add(childId);
    }
    if (diedInfant(snapshot, childId)) {
      infants.add(childId);
    }
  }
  for (const personId of snapshot.persons.keys()) {
    if (isUnnamed(snapshot, personId)) {
      unnamed.add(personId);
    }
  }
  const inLaws = new Set<string>();
  if (blood) {
    for (const partners of snapshot.partnersByFamily.values()) {
      if (!partners.some((partner) => blood.has(partner.personId))) {
        continue;
      }
      for (const partner of partners) {
        const id = partner.personId;
        if (
          !blood.has(id) &&
          (snapshot.familiesByChild.get(id) ?? []).length > 0
        ) {
          inLaws.add(id);
        }
      }
    }
  }
  const members = {
    formerPartners: formerPartnersOf(snapshot, former),
    inLawAncestors: inLaws,
    infants,
    stepChildren: steps,
    unnamed,
  };
  const dropChild = (link: FamilyChild): boolean =>
    (!include.stepChildren && isStepLink(link)) ||
    (!include.infants && infants.has(link.childId)) ||
    (!include.unnamed && unnamed.has(link.childId)) ||
    (!include.inLawAncestors && inLaws.has(link.childId));
  const familiesByChild = new Map<string, readonly FamilyChild[]>();
  for (const [id, links] of snapshot.familiesByChild) {
    familiesByChild.set(
      id,
      links.filter((link) => !dropChild(link))
    );
  }
  const childrenByFamily = new Map<string, readonly FamilyChild[]>();
  for (const [id, links] of snapshot.childrenByFamily) {
    childrenByFamily.set(
      id,
      links.filter((link) => !dropChild(link))
    );
  }
  const familiesByPartner = new Map<string, readonly string[]>();
  for (const [id, families] of snapshot.familiesByPartner) {
    familiesByPartner.set(
      id,
      include.formerPartners
        ? families
        : families.filter((familyId) => !former.has(familyId))
    );
  }
  // Who the switches left without any tie stays off, not alone on a poster of everyone.
  const persons = new Map(
    [...snapshot.persons].filter(
      ([id]) =>
        linked(id, familiesByChild, familiesByPartner) ||
        !linked(id, snapshot.familiesByChild, snapshot.familiesByPartner)
    )
  );
  return {
    members,
    snapshot: {
      ...snapshot,
      childrenByFamily,
      familiesByChild,
      familiesByPartner,
      persons,
    },
  };
};
