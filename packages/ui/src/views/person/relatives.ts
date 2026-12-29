import {
  birthOf,
  childrenOf,
  deathOf,
  parentsOf,
  marriageOf,
  relationIn,
  unionEndOf,
  unionSinceOf,
} from "@urahn/core";
import type {
  ChildOptions,
  FamilyChild,
  FamilyType,
  LifeEvent,
  ParentRelation,
  TreeSnapshot,
} from "@urahn/core";

import { nextChildOrder } from "../../components/editors/family-plan";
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
        relation: relationIn(link, partner.slot),
        slot: partner.slot === 1 ? 1 : 2,
      })
    ),
  }));

/**
 * The parents a person has by birth, adoption or care: every partner of
 * their families, without those they are only a step-child of. A
 * step-parent recorded in a family is a parent there, but shares no
 * siblings and no other partners with the child.
 */
const parentIdsOf = (
  snapshot: TreeSnapshot,
  personId: string,
  step: boolean
): Set<string> =>
  new Set(
    parentsOf(snapshot, personId)
      .filter((link) => (link.relation === "step") === step)
      .map((link) => link.parentId)
  );

const ownParentIdsOf = (snapshot: TreeSnapshot, personId: string) =>
  parentIdsOf(snapshot, personId, false);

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

/** Where a birth puts a person in an order; last without a date. */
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
          relationIn(link, partner.slot) !== "step" &&
          relationIn(child, partner.slot) !== "step"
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

// --- Step relatives ---------------------------------------------------------

/** Earliest and latest day a fact can fall on, `null` where it is open. */
const earliest = (event: LifeEvent | undefined): number | null =>
  event?.dateSortMin ?? null;
const latest = (event: LifeEvent | undefined): number | null =>
  event?.dateSortMax ?? null;

const isBefore = (first: number | null, second: number | null): boolean =>
  first !== null && second !== null && first < second;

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
    isBefore(latest(unionEndOf(snapshot, familyId)), born) ||
    isBefore(
      latest(deathOf(snapshot, childId)),
      earliest(
        unionSinceOf(snapshot, familyId) ?? marriageOf(snapshot, familyId)
      )
    )
  );
};

/**
 * The partner's children from their other unions, who are no children of
 * the person: step-children through the union by marriage alone, by birth.
 * A child recorded in the union itself is left out here (`unionChildrenOf`).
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
    childrenOf(snapshot, personId).map((child) => child.childId)
  );
  const found = new Set<string>();
  for (const child of childrenOf(snapshot, partnerId)) {
    const isStep =
      child.familyId !== familyId &&
      child.relation !== "step" &&
      child.childId !== personId &&
      !own.has(child.childId) &&
      unionMetChild(snapshot, familyId, personId, child.childId);
    if (isStep) {
      found.add(child.childId);
    }
  }
  return [...found].toSorted(
    (a, b) => birthSort(snapshot, a) - birthSort(snapshot, b)
  );
};

/**
 * How old a child was at the wedding of a union, where the dates tell;
 * `null` without a wedding or a birth date.
 */
export const ageAtUnion = (
  snapshot: TreeSnapshot,
  marriage: LifeEvent | undefined,
  childId: string
): TimelineAge | null =>
  marriage
    ? ageAt(birthOf(snapshot, childId), deathOf(snapshot, childId), marriage)
    : null;

/** From this age a person counts as grown up (a step-child at a wedding, a death). */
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
  const parents = parentsOf(snapshot, childId);
  const relationTo = (partnerId: string): ParentRelation =>
    parents.find((link) => link.parentId === partnerId)?.relation ??
    "biological";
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
    sortOrder: nextChildOrder(snapshot, familyId),
  };
};

export interface StepParent {
  personId: string;
  /** The parents whose partner they were. */
  viaParentIds: string[];
  /** The first union with those parents that was found. */
  familyId: string;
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
  const parents = parentsOf(snapshot, personId);
  const own = new Set(
    parents
      .filter((link) => link.relation !== "step")
      .map((link) => link.parentId)
  );
  const ownFamilies = new Set(parents.map((link) => link.familyId));
  const recorded = new Set(parents.map((link) => link.parentId));
  const found = new Map<string, { via: Set<string>; familyId: string }>();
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
            familyId,
            via: new Set<string>(),
          };
          entry.via.add(parentId);
          found.set(partner.personId, entry);
        }
      }
    }
  }
  return [...found.entries()]
    .map(([id, { via, familyId }]) => ({
      familyId,
      personId: id,
      viaParentIds: [...via],
    }))
    .toSorted(
      (a, b) =>
        birthSort(snapshot, a.personId) - birthSort(snapshot, b.personId)
    );
};

/** A step-parent, and the link that says the child grew up with them. */
export interface StepTie extends StepParent {
  /** The child's link to the step family; `null` while nothing says so. */
  link: FamilyChild | null;
}

const hasStepParent = (snapshot: TreeSnapshot, link: FamilyChild): boolean =>
  (snapshot.partnersByFamily.get(link.familyId) ?? []).some(
    (partner) => relationIn(link, partner.slot) === "step"
  );

/**
 * What a link says when it only records where a child grew up: with one of
 * its parents and that parent's partner, while the family that makes it a
 * child of that parent is another one. That family is the one without a
 * step-parent, else the first recorded (ids are in order of time). `null`
 * for every other link, also for the only one a child has to the parent,
 * which cannot be taken off without taking the child from them.
 */
export const raisedTieOf = (
  snapshot: TreeSnapshot,
  link: FamilyChild
): (StepTie & { link: FamilyChild }) | null => {
  const partners = snapshot.partnersByFamily.get(link.familyId) ?? [];
  const step = partners.find(
    (partner) => relationIn(link, partner.slot) === "step"
  );
  const parent = partners.find(
    (partner) => relationIn(link, partner.slot) !== "step"
  );
  if (!(step && parent)) {
    return null;
  }
  const isElsewhere = (snapshot.familiesByChild.get(link.childId) ?? []).some(
    (other) =>
      other.familyId !== link.familyId &&
      (snapshot.partnersByFamily.get(other.familyId) ?? []).some(
        (partner) =>
          partner.personId === parent.personId &&
          relationIn(other, partner.slot) !== "step"
      ) &&
      (!hasStepParent(snapshot, other) || other.id < link.id)
  );
  return isElsewhere
    ? {
        familyId: link.familyId,
        link,
        personId: step.personId,
        viaParentIds: [parent.personId],
      }
    : null;
};

/**
 * Every step-parent of a person, by birth: those the person grew up with
 * and those by marriage alone. All pages that say or change it read it here.
 */
export const stepTiesOf = (
  snapshot: TreeSnapshot,
  personId: string
): StepTie[] =>
  [
    ...(snapshot.familiesByChild.get(personId) ?? []).flatMap(
      (link) => raisedTieOf(snapshot, link) ?? []
    ),
    ...stepParentsOf(snapshot, personId).map((parent) => ({
      ...parent,
      link: null,
    })),
  ].toSorted(
    (a, b) => birthSort(snapshot, a.personId) - birthSort(snapshot, b.personId)
  );

export interface UnionChildren {
  /** Children of the person, with where else each grew up or could have. */
  kids: { child: FamilyChild; elsewhere: StepTie[] }[];
  /** Step-children who have no other family with the partner. */
  raised: FamilyChild[];
  /** The partner's children by birth: grown up here, or by marriage alone. */
  steps: { childId: string; tie: StepTie }[];
}

/**
 * Who stands under a union on a person's page. A child with a family of
 * its own elsewhere stands once: with the step-parent as a step-child, with
 * the parent among the children of that other union. The step-children keep
 * one order, so a row stays where it is when its switch is pressed.
 */
export const unionChildrenOf = (
  snapshot: TreeSnapshot,
  personId: string,
  union: Union
): UnionChildren => {
  const { familyId, partnerId, slot } = union;
  const kids: UnionChildren["kids"] = [];
  const raised: FamilyChild[] = [];
  const steps: UnionChildren["steps"] = stepChildrenOf(
    snapshot,
    personId,
    union
  ).map((childId) => ({
    childId,
    tie: {
      familyId,
      link: null,
      personId,
      viaParentIds: partnerId ? [partnerId] : [],
    },
  }));
  for (const child of union.children) {
    const { childId } = child;
    const tie = raisedTieOf(snapshot, child);
    if (relationIn(child, slot) === "step") {
      if (tie) {
        steps.push({ childId, tie });
      } else {
        raised.push(child);
      }
    } else if (!tie) {
      const elsewhere = stepTiesOf(snapshot, childId).filter(
        (other) =>
          other.familyId !== familyId && other.viaParentIds.includes(personId)
      );
      kids.push({ child, elsewhere });
    }
  }
  return {
    kids,
    raised,
    steps: steps.toSorted(
      (a, b) => birthSort(snapshot, a.childId) - birthSort(snapshot, b.childId)
    ),
  };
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
  const stepIds = parentIdsOf(snapshot, personId, true);
  for (const parent of stepParents) {
    stepIds.add(parent.personId);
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
        const shares = parentsOf(snapshot, child.childId).some(
          (link) => link.relation !== "step" && own.has(link.parentId)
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
      const self = partners.find((partner) => partner.personId === personId);
      const partnerId =
        partners.find((partner) => partner.personId !== personId)?.personId ??
        null;
      return {
        children: [...(snapshot.childrenByFamily.get(familyId) ?? [])],
        familyId,
        marriage: marriageOf(snapshot, familyId),
        partnerId,
        partnerRowId: self?.id ?? null,
        slot: self?.slot === 2 ? 2 : 1,
        type: snapshot.families.get(familyId)?.type ?? "unknown",
      };
    })
    .toSorted((a, b) => unionSort(snapshot, a) - unionSort(snapshot, b));
