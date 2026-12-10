import { birthOf, deathOf } from "@urahn/core";
import type {
  ChildOptions,
  FamilyChild,
  FamilyPartner,
  FamilyType,
  LifeEvent,
  ParentRelation,
  TreeSnapshot,
} from "@urahn/core";

import { ageAt } from "./timeline";
import type { TimelineAge } from "./timeline";

export interface ParentSlot {
  personId: string;
  slot: 1 | 2;
  relation: ParentRelation;
  /** The `family_partners` row, for removing the link. */
  partnerRowId: string;
}

export interface ParentFamily {
  familyId: string;
  /** The person's `family_children` row in this family. */
  link: FamilyChild;
  parents: ParentSlot[];
}

/** The families a person grew up in, with the relation to each parent. */
export const parentFamiliesOf = (
  snapshot: TreeSnapshot,
  personId: string
): ParentFamily[] =>
  (snapshot.familiesByChild.get(personId) ?? []).map((link) => ({
    familyId: link.familyId,
    link,
    parents: (snapshot.partnersByFamily.get(link.familyId) ?? []).map(
      (partner) => ({
        partnerRowId: partner.id,
        personId: partner.personId,
        relation:
          partner.slot === 1
            ? link.relationToPartner1
            : link.relationToPartner2,
        slot: partner.slot === 1 ? 1 : 2,
      })
    ),
  }));

/** How a child is related to the partner in `slot` of its family. */
export const relationIn = (link: FamilyChild, slot: number): ParentRelation =>
  slot === 1 ? link.relationToPartner1 : link.relationToPartner2;

const partnerRelation = (
  link: FamilyChild,
  partner: FamilyPartner
): ParentRelation => relationIn(link, partner.slot);

/**
 * The parents a person has by birth, adoption or care: every partner of
 * their families, without those they are only a step-child of. A
 * step-parent recorded in a family is a parent there, but shares no
 * siblings and no other partners with the child.
 */
const ownParentIdsOf = (
  snapshot: TreeSnapshot,
  personId: string
): Set<string> => {
  const ids = new Set<string>();
  for (const link of snapshot.familiesByChild.get(personId) ?? []) {
    for (const partner of snapshot.partnersByFamily.get(link.familyId) ?? []) {
      if (partnerRelation(link, partner) !== "step") {
        ids.add(partner.personId);
      }
    }
  }
  return ids;
};

export interface HalfSibling {
  personId: string;
  /** The parents shared with the person. */
  sharedParentIds: string[];
}

export interface SiblingGroups {
  /** Children of the same parent family, in family order. */
  full: string[];
  /** Children of a parent's other unions. */
  half: HalfSibling[];
}

const birthSort = (snapshot: TreeSnapshot, personId: string): number =>
  birthOf(snapshot, personId)?.dateSortMin ?? Number.MAX_SAFE_INTEGER;

/**
 * Siblings grouped by how they are related: full siblings share every
 * parent of a family, half-siblings one of them, through that family or
 * another union of a parent. Who shares no parent but a step-parent is a
 * step-sibling (`stepSiblingsOf`).
 */
export const siblingGroupsOf = (
  snapshot: TreeSnapshot,
  personId: string
): SiblingGroups => {
  const own = ownParentIdsOf(snapshot, personId);
  const full = new Set<string>();
  const candidates = new Set<string>();
  for (const link of snapshot.familiesByChild.get(personId) ?? []) {
    const partners = snapshot.partnersByFamily.get(link.familyId) ?? [];
    for (const child of snapshot.childrenByFamily.get(link.familyId) ?? []) {
      if (child.childId === personId) {
        continue;
      }
      const sharesAll = partners.every(
        (partner) =>
          partnerRelation(link, partner) !== "step" &&
          partnerRelation(child, partner) !== "step"
      );
      if (sharesAll) {
        full.add(child.childId);
      } else {
        candidates.add(child.childId);
      }
    }
  }
  for (const parentId of own) {
    for (const familyId of snapshot.familiesByPartner.get(parentId) ?? []) {
      for (const child of snapshot.childrenByFamily.get(familyId) ?? []) {
        candidates.add(child.childId);
      }
    }
  }
  const half: HalfSibling[] = [];
  for (const candidateId of candidates) {
    if (candidateId === personId || full.has(candidateId)) {
      continue;
    }
    const theirs = ownParentIdsOf(snapshot, candidateId);
    const shared = [...own].filter((id) => theirs.has(id));
    if (shared.length > 0) {
      half.push({ personId: candidateId, sharedParentIds: shared });
    }
  }
  const byBirth = (a: string, b: string): number =>
    birthSort(snapshot, a) - birthSort(snapshot, b);
  return {
    full: [...full].toSorted(byBirth),
    half: half.toSorted((a, b) => byBirth(a.personId, b.personId)),
  };
};

export interface Union {
  familyId: string;
  type: FamilyType;
  partnerId: string | null;
  /** The person's own `family_partners` row in this union. */
  partnerRowId: string | null;
  /** The person's slot in the union, which their children's relation names. */
  slot: 1 | 2;
  marriage: LifeEvent | undefined;
  children: FamilyChild[];
}

const MARRIAGE_TYPES: readonly string[] = [
  "marriage",
  "marriage_banns",
  "engagement",
];

/** The preferred "wedding" fact of a union: marriage, else banns, … */
export const marriageOf = (
  snapshot: TreeSnapshot,
  familyId: string
): LifeEvent | undefined => {
  let best: LifeEvent | undefined;
  for (const event of snapshot.eventsByFamily.get(familyId) ?? []) {
    const rank = MARRIAGE_TYPES.indexOf(event.type);
    if (rank === -1) {
      continue;
    }
    const bestRank = best ? MARRIAGE_TYPES.indexOf(best.type) : Infinity;
    const better =
      rank < bestRank ||
      (rank === bestRank && event.isPrimary && !best?.isPrimary);
    if (better) {
      best = event;
    }
  }
  return best;
};

// --- Step relatives ---------------------------------------------------------

/** Earliest and latest day a fact can fall on, `null` where it is open. */
const earliest = (event: LifeEvent | undefined): number | null =>
  event?.dateSortMin ?? null;
const latest = (event: LifeEvent | undefined): number | null =>
  event?.dateSortMax ?? null;

const isBefore = (first: number | null, second: number | null): boolean =>
  first !== null && second !== null && first < second;

const endOf = (snapshot: TreeSnapshot, familyId: string) =>
  (snapshot.eventsByFamily.get(familyId) ?? []).find(
    (event) => event.type === "divorce"
  );

/**
 * Whether the partner of a parent in `familyId` was a step-parent of
 * `childId`: their union and the child's life must have met. What the
 * dates do not rule out counts, so a tree without dates shows every
 * partner: the step-parent died, or the union ended, before the child
 * was born, or the child died before the union began.
 */
const unionMetChild = (
  snapshot: TreeSnapshot,
  familyId: string,
  stepParentId: string,
  childId: string
): boolean => {
  const born = earliest(birthOf(snapshot, childId));
  return !(
    isBefore(latest(deathOf(snapshot, stepParentId)), born) ||
    isBefore(latest(endOf(snapshot, familyId)), born) ||
    isBefore(
      latest(deathOf(snapshot, childId)),
      earliest(marriageOf(snapshot, familyId))
    )
  );
};

/**
 * The partner's children from their other unions, who are no children of
 * the person: step-children through the union by marriage alone, by birth.
 * A child recorded in the union itself (`raisedIn`) is left out here.
 */
export const stepChildrenOf = (
  snapshot: TreeSnapshot,
  personId: string,
  { familyId, partnerId }: Pick<Union, "familyId" | "partnerId">
): string[] => {
  if (!partnerId) {
    return [];
  }
  const own = new Set(
    (snapshot.familiesByPartner.get(personId) ?? []).flatMap((id) =>
      (snapshot.childrenByFamily.get(id) ?? []).map((child) => child.childId)
    )
  );
  const found = new Set<string>();
  for (const otherId of snapshot.familiesByPartner.get(partnerId) ?? []) {
    if (otherId === familyId) {
      continue;
    }
    const partnerSlot = (snapshot.partnersByFamily.get(otherId) ?? []).find(
      (partner) => partner.personId === partnerId
    )?.slot;
    for (const child of snapshot.childrenByFamily.get(otherId) ?? []) {
      const isStep =
        child.childId !== personId &&
        !own.has(child.childId) &&
        relationIn(child, partnerSlot ?? 1) !== "step" &&
        unionMetChild(snapshot, familyId, personId, child.childId);
      if (isStep) {
        found.add(child.childId);
      }
    }
  }
  return [...found].toSorted(
    (a, b) => birthSort(snapshot, a) - birthSort(snapshot, b)
  );
};

/**
 * Children recorded in a union as the step-child of the person: they grew
 * up in it. Those children are left out of `stepChildrenOf`.
 */
export const raisedIn = (union: Union): FamilyChild[] =>
  union.children.filter((child) => relationIn(child, union.slot) === "step");

/**
 * How old a child was when a union began, where the dates tell; `null`
 * without a wedding or a birth date.
 */
export const ageAtUnion = (
  snapshot: TreeSnapshot,
  familyId: string,
  childId: string
): TimelineAge | null => {
  const marriage = marriageOf(snapshot, familyId);
  if (!marriage) {
    return null;
  }
  return ageAt(
    birthOf(snapshot, childId),
    deathOf(snapshot, childId),
    marriage
  );
};

/** From this age a child joins a later marriage of a parent as an adult. */
export const ADULT_YEARS = 18;

/**
 * The relations of a child taken into a union as the step-child of
 * `stepParentId`: step to them, and to the other partner what the child
 * already is to them in another family (by birth where nothing says so).
 */
export const raisedLink = (
  snapshot: TreeSnapshot,
  familyId: string,
  childId: string,
  stepParentId: string
): ChildOptions => {
  const partners = snapshot.partnersByFamily.get(familyId) ?? [];
  const relationTo = (partnerId: string): ParentRelation => {
    for (const link of snapshot.familiesByChild.get(childId) ?? []) {
      for (const partner of snapshot.partnersByFamily.get(link.familyId) ??
        []) {
        if (partner.personId === partnerId) {
          return partnerRelation(link, partner);
        }
      }
    }
    return "biological";
  };
  const forSlot = (slot: 1 | 2): ParentRelation => {
    const partner = partners.find((entry) => entry.slot === slot);
    if (!partner) {
      return "unknown";
    }
    return partner.personId === stepParentId
      ? "step"
      : relationTo(partner.personId);
  };
  return {
    relationToPartner1: forSlot(1),
    relationToPartner2: forSlot(2),
    sortOrder: (snapshot.childrenByFamily.get(familyId) ?? []).length,
  };
};

export interface StepParent {
  personId: string;
  /** The parents whose partner they were. */
  viaParentIds: string[];
  /** The unions with those parents, the first being the earliest found. */
  familyIds: string[];
}

/**
 * Partners of a parent from other unions, who are no parents of the person
 * themselves and whose union with the parent met the person's life. A
 * step-parent recorded in one of the person's families is a parent there.
 */
export const stepParentsOf = (
  snapshot: TreeSnapshot,
  personId: string
): StepParent[] => {
  const own = ownParentIdsOf(snapshot, personId);
  const ownFamilies = new Set(
    (snapshot.familiesByChild.get(personId) ?? []).map((link) => link.familyId)
  );
  const recorded = new Set(
    [...ownFamilies].flatMap((familyId) =>
      (snapshot.partnersByFamily.get(familyId) ?? []).map(
        (partner) => partner.personId
      )
    )
  );
  const found = new Map<string, { via: Set<string>; families: string[] }>();
  for (const parentId of own) {
    for (const familyId of snapshot.familiesByPartner.get(parentId) ?? []) {
      if (ownFamilies.has(familyId)) {
        continue;
      }
      for (const partner of snapshot.partnersByFamily.get(familyId) ?? []) {
        const isStep =
          partner.personId !== parentId &&
          partner.personId !== personId &&
          !recorded.has(partner.personId) &&
          unionMetChild(snapshot, familyId, partner.personId, personId);
        if (isStep) {
          const entry = found.get(partner.personId) ?? {
            families: [],
            via: new Set<string>(),
          };
          entry.via.add(parentId);
          entry.families.push(familyId);
          found.set(partner.personId, entry);
        }
      }
    }
  }
  return [...found.entries()]
    .map(([id, { via, families }]) => ({
      familyIds: families,
      personId: id,
      viaParentIds: [...via],
    }))
    .toSorted(
      (a, b) =>
        birthSort(snapshot, a.personId) - birthSort(snapshot, b.personId)
    );
};

/**
 * Children of a step-parent who share no parent with the person: step
 * siblings, by birth. Step-parents count whether they are read from the
 * tree or recorded in one of the person's families.
 */
export const stepSiblingsOf = (
  snapshot: TreeSnapshot,
  personId: string,
  stepParents: readonly StepParent[],
  siblings: SiblingGroups
): string[] => {
  const own = ownParentIdsOf(snapshot, personId);
  const stepIds = new Set(stepParents.map((parent) => parent.personId));
  for (const link of snapshot.familiesByChild.get(personId) ?? []) {
    for (const partner of snapshot.partnersByFamily.get(link.familyId) ?? []) {
      if (partnerRelation(link, partner) === "step") {
        stepIds.add(partner.personId);
      }
    }
  }
  const known = new Set([
    personId,
    ...siblings.full,
    ...siblings.half.map((sibling) => sibling.personId),
  ]);
  const found = new Set<string>();
  for (const stepId of stepIds) {
    for (const familyId of snapshot.familiesByPartner.get(stepId) ?? []) {
      for (const child of snapshot.childrenByFamily.get(familyId) ?? []) {
        const shares = [...ownParentIdsOf(snapshot, child.childId)].some((id) =>
          own.has(id)
        );
        if (!(known.has(child.childId) || shares)) {
          found.add(child.childId);
        }
      }
    }
  }
  return [...found].toSorted(
    (a, b) => birthSort(snapshot, a) - birthSort(snapshot, b)
  );
};

const unionSort = (snapshot: TreeSnapshot, union: Union): number => {
  const [firstChild] = union.children;
  return (
    union.marriage?.dateSortMin ??
    (firstChild
      ? birthSort(snapshot, firstChild.childId)
      : Number.MAX_SAFE_INTEGER)
  );
};

/** A person's unions in chronological order, each with its children. */
export const unionsOf = (snapshot: TreeSnapshot, personId: string): Union[] =>
  (snapshot.familiesByPartner.get(personId) ?? [])
    .map((familyId): Union => {
      const partners = snapshot.partnersByFamily.get(familyId) ?? [];
      const partnerId =
        partners.find((partner) => partner.personId !== personId)?.personId ??
        null;
      return {
        children: [...(snapshot.childrenByFamily.get(familyId) ?? [])],
        familyId,
        marriage: marriageOf(snapshot, familyId),
        partnerId,
        partnerRowId:
          partners.find((partner) => partner.personId === personId)?.id ?? null,
        slot:
          partners.find((partner) => partner.personId === personId)?.slot === 2
            ? 2
            : 1,
        type: snapshot.families.get(familyId)?.type ?? "unknown",
      };
    })
    .toSorted((a, b) => unionSort(snapshot, a) - unionSort(snapshot, b));
