import { birthOf } from "@tilia/core";
import type {
  FamilyChild,
  FamilyType,
  LifeEvent,
  ParentRelation,
  TreeSnapshot,
} from "@tilia/core";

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
      return {
        children: [...(snapshot.childrenByFamily.get(familyId) ?? [])],
        familyId,
        marriage: marriageOf(snapshot, familyId),
        partnerId:
          partners.find((partner) => partner.personId !== personId)?.personId ??
          null,
        partnerRowId:
          partners.find((partner) => partner.personId === personId)?.id ?? null,
        type: snapshot.families.get(familyId)?.type ?? "unknown",
      };
    })
    .toSorted((a, b) => unionSort(snapshot, a) - unionSort(snapshot, b));
