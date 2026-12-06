import { birthOf, deathOf } from "@urahn/core";
import type {
  FamilyChild,
  FamilyType,
  LifeEvent,
  ParentRelation,
  TreeSnapshot,
} from "@urahn/core";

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
 * Siblings grouped by how they are related: full siblings share a parent
 * family, half-siblings come from another union of one of the parents.
 */
export const siblingGroupsOf = (
  snapshot: TreeSnapshot,
  personId: string
): SiblingGroups => {
  const ownFamilies = new Set<string>();
  const full = new Set<string>();
  const parentIds = new Set<string>();
  for (const link of snapshot.familiesByChild.get(personId) ?? []) {
    ownFamilies.add(link.familyId);
    for (const child of snapshot.childrenByFamily.get(link.familyId) ?? []) {
      if (child.childId !== personId) {
        full.add(child.childId);
      }
    }
    for (const partner of snapshot.partnersByFamily.get(link.familyId) ?? []) {
      parentIds.add(partner.personId);
    }
  }
  const half = new Map<string, Set<string>>();
  for (const parentId of parentIds) {
    for (const familyId of snapshot.familiesByPartner.get(parentId) ?? []) {
      if (ownFamilies.has(familyId)) {
        continue;
      }
      for (const child of snapshot.childrenByFamily.get(familyId) ?? []) {
        if (child.childId !== personId && !full.has(child.childId)) {
          const shared = half.get(child.childId) ?? new Set<string>();
          shared.add(parentId);
          half.set(child.childId, shared);
        }
      }
    }
  }
  const byBirth = (a: string, b: string): number =>
    birthSort(snapshot, a) - birthSort(snapshot, b);
  return {
    full: [...full].toSorted(byBirth),
    half: [...half.entries()]
      .map(([id, shared]) => ({ personId: id, sharedParentIds: [...shared] }))
      .toSorted((a, b) => byBirth(a.personId, b.personId)),
  };
};

export interface Union {
  familyId: string;
  type: FamilyType;
  partnerId: string | null;
  /** The person's own `family_partners` row in this union. */
  partnerRowId: string | null;
  marriage: LifeEvent | undefined;
  children: FamilyChild[];
  /** The partner's children from other unions, by birth. */
  stepChildren: string[];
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

const DIVORCE_TYPES: ReadonlySet<string> = new Set(["divorce"]);

/** Earliest and latest day a fact can fall on, `null` where it is open. */
const earliest = (event: LifeEvent | undefined): number | null =>
  event?.dateSortMin ?? null;
const latest = (event: LifeEvent | undefined): number | null =>
  event?.dateSortMax ?? null;

const isBefore = (first: number | null, second: number | null): boolean =>
  first !== null && second !== null && first < second;

const endOf = (snapshot: TreeSnapshot, familyId: string) =>
  (snapshot.eventsByFamily.get(familyId) ?? []).find((event) =>
    DIVORCE_TYPES.has(event.type)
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

/** Everyone who is a parent of the person in one of their families. */
const parentIdsOf = (snapshot: TreeSnapshot, personId: string): Set<string> =>
  new Set(
    (snapshot.familiesByChild.get(personId) ?? []).flatMap((link) =>
      (snapshot.partnersByFamily.get(link.familyId) ?? []).map(
        (partner) => partner.personId
      )
    )
  );

/**
 * The partner's children from their other unions, who are no children of
 * the person: step-children through the union `familyId`.
 */
const stepChildrenIn = (
  snapshot: TreeSnapshot,
  personId: string,
  partnerId: string,
  familyId: string
): string[] => {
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
    for (const child of snapshot.childrenByFamily.get(otherId) ?? []) {
      const isStep =
        child.childId !== personId &&
        !own.has(child.childId) &&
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

export interface StepParent {
  personId: string;
  /** The parents whose partner they were. */
  viaParentIds: string[];
}

/**
 * Partners of a parent from other unions, who are no parents of the person
 * themselves and whose union with the parent met the person's life.
 */
export const stepParentsOf = (
  snapshot: TreeSnapshot,
  personId: string
): StepParent[] => {
  const parents = parentIdsOf(snapshot, personId);
  const ownFamilies = new Set(
    (snapshot.familiesByChild.get(personId) ?? []).map((link) => link.familyId)
  );
  const found = new Map<string, Set<string>>();
  for (const parentId of parents) {
    for (const familyId of snapshot.familiesByPartner.get(parentId) ?? []) {
      if (ownFamilies.has(familyId)) {
        continue;
      }
      for (const partner of snapshot.partnersByFamily.get(familyId) ?? []) {
        const isStep =
          partner.personId !== parentId &&
          partner.personId !== personId &&
          !parents.has(partner.personId) &&
          unionMetChild(snapshot, familyId, partner.personId, personId);
        if (isStep) {
          const via = found.get(partner.personId) ?? new Set<string>();
          via.add(parentId);
          found.set(partner.personId, via);
        }
      }
    }
  }
  return [...found.entries()]
    .map(([id, via]) => ({ personId: id, viaParentIds: [...via] }))
    .toSorted(
      (a, b) =>
        birthSort(snapshot, a.personId) - birthSort(snapshot, b.personId)
    );
};

/**
 * Children of a step-parent who share no parent with the person: step
 * siblings, by birth.
 */
export const stepSiblingsOf = (
  snapshot: TreeSnapshot,
  personId: string,
  stepParents: readonly StepParent[],
  siblings: SiblingGroups
): string[] => {
  const parents = parentIdsOf(snapshot, personId);
  const known = new Set([
    personId,
    ...siblings.full,
    ...siblings.half.map((sibling) => sibling.personId),
  ]);
  const found = new Set<string>();
  for (const { personId: stepId } of stepParents) {
    for (const familyId of snapshot.familiesByPartner.get(stepId) ?? []) {
      for (const child of snapshot.childrenByFamily.get(familyId) ?? []) {
        const shares = [...parentIdsOf(snapshot, child.childId)].some((id) =>
          parents.has(id)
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
    .map((familyId) => {
      const partners = snapshot.partnersByFamily.get(familyId) ?? [];
      const partnerId =
        partners.find((partner) => partner.personId !== personId)?.personId ??
        null;
      return {
        children: [...(snapshot.childrenByFamily.get(familyId) ?? [])],
        familyId,
        marriage: marriageOf(snapshot, familyId),
        partnerId,
        stepChildren: partnerId
          ? stepChildrenIn(snapshot, personId, partnerId, familyId)
          : [],
        partnerRowId:
          partners.find((partner) => partner.personId === personId)?.id ?? null,
        type: snapshot.families.get(familyId)?.type ?? "unknown",
      };
    })
    .toSorted((a, b) => unionSort(snapshot, a) - unionSort(snapshot, b));
