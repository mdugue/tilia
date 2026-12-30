import {
  addChild,
  addFamily,
  addPartner,
  canMergeFamilies,
  ChildTies,
  familiesOfCouple,
  familyChildren,
  familyPartners,
  mergeFamilies,
} from "@urahn/core";
import type { TieAnswer, TreeSnapshot, Tx } from "@urahn/core";

export type PartnerSlot = 1 | 2;

/** Where a person being linked into the tree ends up. */
export type FamilyPlan =
  | { kind: "fill-slot"; familyId: string; slot: PartnerSlot }
  | { kind: "add-child"; familyId: string; sortOrder: number }
  | {
      kind: "new-family";
      /** Which role the linked person takes in the new family. */
      as: "partner" | "child";
      /** The existing person in the other role. */
      partnerId: string | null;
      childId: string | null;
    }
  /**
   * The person would make a couple that already has a family: the two
   * families become one instead (D-120).
   */
  | {
      kind: "merge-family";
      keepId: string;
      otherId: string;
    }
  | {
      kind: "none";
      reason: "family-full" | "already-linked" | "self" | "couple-exists";
    };

/** The free partner slot of a family, or `null` when both are taken. */
export const freeSlotOf = (
  snapshot: TreeSnapshot,
  familyId: string
): PartnerSlot | null => {
  const taken = new Set(
    (snapshot.partnersByFamily.get(familyId) ?? []).map(
      (partner) => partner.slot
    )
  );
  if (!taken.has(1)) {
    return 1;
  }
  return taken.has(2) ? null : 2;
};

const isPartnerIn = (
  snapshot: TreeSnapshot,
  familyId: string,
  personId: string
): boolean =>
  (snapshot.partnersByFamily.get(familyId) ?? []).some(
    (partner) => partner.personId === personId
  );

const isChildIn = (
  snapshot: TreeSnapshot,
  familyId: string,
  personId: string
): boolean =>
  (snapshot.childrenByFamily.get(familyId) ?? []).some(
    (child) => child.childId === personId
  );

/** Sort position for a child appended to a family. */
export const nextChildOrder = (
  snapshot: TreeSnapshot,
  familyId: string
): number => {
  const children = snapshot.childrenByFamily.get(familyId) ?? [];
  return Math.max(
    children.length,
    ...children.map((child) => child.sortOrder + 1)
  );
};

/**
 * The family `partnerId` already has with the partner of `familyId`, a
 * family with one partner: filling its free place would double the couple.
 */
const coupleFamilyOf = (
  snapshot: TreeSnapshot,
  familyId: string,
  partnerId: string
): string | null => {
  const [partner] = snapshot.partnersByFamily.get(familyId) ?? [];
  if (!partner) {
    return null;
  }
  const [existing] = familiesOfCouple(snapshot, partner.personId, partnerId);
  return existing ?? null;
};

/**
 * Fills the free place of `familyId` with `partnerId`. Where the two
 * partners are already a couple elsewhere, the families become one
 * instead: `keepCouple` keeps the couple's family, otherwise `familyId`
 * stays (the page that asked shows it).
 */
const fillPlace = (
  snapshot: TreeSnapshot,
  familyId: string,
  partnerId: string,
  slot: PartnerSlot,
  keepCouple: boolean
): FamilyPlan => {
  const existing = coupleFamilyOf(snapshot, familyId, partnerId);
  if (!existing) {
    return { familyId, kind: "fill-slot", slot };
  }
  if (!canMergeFamilies(snapshot, familyId, existing)) {
    return { kind: "none", reason: "couple-exists" };
  }
  return keepCouple
    ? { keepId: existing, kind: "merge-family", otherId: familyId }
    : { keepId: familyId, kind: "merge-family", otherId: existing };
};

/**
 * Adds `partnerId` to a specific union. A family holds at most two
 * partners, so a full one is refused; a couple has one family, so a
 * couple that has one elsewhere is merged with this one.
 */
export const planJoinFamily = (
  snapshot: TreeSnapshot,
  familyId: string,
  partnerId: string
): FamilyPlan => {
  if (isPartnerIn(snapshot, familyId, partnerId)) {
    return { kind: "none", reason: "already-linked" };
  }
  if (isChildIn(snapshot, familyId, partnerId)) {
    return { kind: "none", reason: "self" };
  }
  const slot = freeSlotOf(snapshot, familyId);
  return slot
    ? fillPlace(snapshot, familyId, partnerId, slot, false)
    : { kind: "none", reason: "family-full" };
};

/**
 * A parent for `childId`. Fills the free slot of the given parent family,
 * or of the first parent family that still has one; otherwise the child
 * gets a further parent family (e.g. adoptive parents). When the parent
 * and the one already there are a couple with a family of their own (the
 * child's siblings), the child's family joins theirs.
 */
export const planAddParent = (
  snapshot: TreeSnapshot,
  childId: string,
  parentId: string,
  familyId?: string
): FamilyPlan => {
  if (parentId === childId) {
    return { kind: "none", reason: "self" };
  }
  const links = snapshot.familiesByChild.get(childId) ?? [];
  if (links.some((link) => isPartnerIn(snapshot, link.familyId, parentId))) {
    return { kind: "none", reason: "already-linked" };
  }
  if (familyId) {
    return planJoinFamily(snapshot, familyId, parentId);
  }
  for (const link of links) {
    // An elder sister who took the child in is no partner in the family
    // she is a child of herself.
    const slot = isChildIn(snapshot, link.familyId, parentId)
      ? null
      : freeSlotOf(snapshot, link.familyId);
    if (slot) {
      return fillPlace(snapshot, link.familyId, parentId, slot, true);
    }
  }
  return { as: "partner", childId, kind: "new-family", partnerId: null };
};

/**
 * A partner for `personId`: joins the given union when it has a free slot,
 * otherwise founds a new one. An existing union of the two is not doubled.
 */
export const planAddPartner = (
  snapshot: TreeSnapshot,
  personId: string,
  partnerId: string,
  familyId?: string
): FamilyPlan => {
  if (partnerId === personId) {
    return { kind: "none", reason: "self" };
  }
  if (familyId) {
    return planJoinFamily(snapshot, familyId, partnerId);
  }
  const together = (snapshot.familiesByPartner.get(personId) ?? []).some((id) =>
    isPartnerIn(snapshot, id, partnerId)
  );
  if (together) {
    return { kind: "none", reason: "already-linked" };
  }
  return {
    as: "partner",
    childId: null,
    kind: "new-family",
    partnerId: personId,
  };
};

/** A child for a specific family. */
export const planChildOfFamily = (
  snapshot: TreeSnapshot,
  familyId: string,
  childId: string
): FamilyPlan => {
  if (isChildIn(snapshot, familyId, childId)) {
    return { kind: "none", reason: "already-linked" };
  }
  if (isPartnerIn(snapshot, familyId, childId)) {
    return { kind: "none", reason: "self" };
  }
  return {
    familyId,
    kind: "add-child",
    sortOrder: nextChildOrder(snapshot, familyId),
  };
};

/**
 * A child for `parentId`: into the given union, else into a new
 * single-parent family (a child from another relationship, whose other
 * parent is not known yet).
 */
export const planAddChild = (
  snapshot: TreeSnapshot,
  parentId: string,
  childId: string,
  familyId?: string
): FamilyPlan => {
  if (childId === parentId) {
    return { kind: "none", reason: "self" };
  }
  const unions = snapshot.familiesByPartner.get(parentId) ?? [];
  if (unions.some((id) => isChildIn(snapshot, id, childId))) {
    return { kind: "none", reason: "already-linked" };
  }
  if (unions.some((id) => isPartnerIn(snapshot, id, childId))) {
    return { kind: "none", reason: "self" };
  }
  if (familyId) {
    return planChildOfFamily(snapshot, familyId, childId);
  }
  return {
    as: "child",
    childId: null,
    kind: "new-family",
    partnerId: parentId,
  };
};

/** Which existing person the user is about to connect, and how. */
export type LinkRequest =
  /** A parent for `personId`, optionally into one of its parent families. */
  | { kind: "parent"; personId: string; familyId?: string }
  /** A partner for `personId`: into the given union, else a new one. */
  | { kind: "partner"; personId: string; familyId?: string }
  /** A child for `personId`: into one of its unions, else a new one. */
  | { kind: "child"; personId: string; familyId?: string }
  /** A partner for a family, independent of any person. */
  | { kind: "family-partner"; familyId: string }
  /** A child for a family. */
  | { kind: "family-child"; familyId: string }
  /** A brother or sister of `personId`: a child of their parent family. */
  | { kind: "sibling"; personId: string; familyId: string };

/** A relative somebody can add, through the person search. */
export interface RelativeSlot {
  /** How the person that is found or created there is linked in. */
  request: LinkRequest;
}

/** A parent of `childId` nobody has entered yet. */
export const missingParent = (childId: string): RelativeSlot => ({
  request: { kind: "parent", personId: childId },
});

export const planLink = (
  snapshot: TreeSnapshot,
  request: LinkRequest,
  pickedId: string
): FamilyPlan => {
  if (request.kind === "parent") {
    return planAddParent(
      snapshot,
      request.personId,
      pickedId,
      request.familyId
    );
  }
  if (request.kind === "partner") {
    return planAddPartner(
      snapshot,
      request.personId,
      pickedId,
      request.familyId
    );
  }
  if (request.kind === "child") {
    return planAddChild(snapshot, request.personId, pickedId, request.familyId);
  }
  return request.kind === "family-partner"
    ? planJoinFamily(snapshot, request.familyId, pickedId)
    : planChildOfFamily(snapshot, request.familyId, pickedId);
};

/**
 * Writes a plan for `personId` (the person being linked). Returns the
 * family the person now belongs to, or `null` when nothing was written.
 * A merge needs the tree the plan was made from, and which ties of children
 * are right where the two families differ (`tieClashesOf`).
 */
export const applyFamilyPlan = (
  tx: Tx,
  plan: FamilyPlan,
  personId: string,
  merging?: { snapshot: TreeSnapshot; ties: readonly TieAnswer[] }
): string | null => {
  if (plan.kind === "none") {
    return null;
  }
  if (plan.kind === "merge-family") {
    if (!merging) {
      throw new Error(
        "A merge of two families needs the tree it was planned on"
      );
    }
    mergeFamilies(
      tx,
      merging.snapshot,
      plan.keepId,
      [plan.otherId],
      new ChildTies(merging.ties)
    );
    return plan.keepId;
  }
  if (plan.kind === "fill-slot") {
    addPartner(tx, plan.familyId, personId, plan.slot);
    return plan.familyId;
  }
  if (plan.kind === "add-child") {
    addChild(tx, plan.familyId, personId, { sortOrder: plan.sortOrder });
    return plan.familyId;
  }
  if (plan.as === "child") {
    const familyId = addFamily(tx, { partner1Id: plan.partnerId });
    addChild(tx, familyId, personId);
    return familyId;
  }
  const familyId = addFamily(tx, {
    partner1Id: plan.partnerId ?? personId,
    partner2Id: plan.partnerId ? personId : null,
  });
  if (plan.childId) {
    addChild(tx, familyId, plan.childId);
  }
  return familyId;
};

/**
 * New `sortOrder` values for the children of a family in the order given
 * (their row ids), for the rows whose place changed. Rows the order leaves
 * out keep their place after the others.
 */
export const orderChildren = (
  children: readonly { id: string; sortOrder: number }[],
  order: readonly string[]
): { id: string; sortOrder: number }[] => {
  const known = new Set(children.map((child) => child.id));
  const ids = [
    ...order.filter((id) => known.has(id)),
    ...children.map((child) => child.id).filter((id) => !order.includes(id)),
  ];
  const before = new Map(children.map((child) => [child.id, child.sortOrder]));
  return ids
    .map((id, index) => ({ id, sortOrder: index }))
    .filter((entry) => before.get(entry.id) !== entry.sortOrder);
};

/**
 * Exchanges the two partner slots. The children's relations are stored per
 * slot, so they move along and keep pointing at the same parent.
 */
export const swapPartners = (
  tx: Tx,
  snapshot: TreeSnapshot,
  familyId: string
): void => {
  for (const partner of snapshot.partnersByFamily.get(familyId) ?? []) {
    tx.update(familyPartners, partner.id, { slot: partner.slot === 1 ? 2 : 1 });
  }
  for (const child of snapshot.childrenByFamily.get(familyId) ?? []) {
    if (child.relationToPartner1 !== child.relationToPartner2) {
      tx.update(familyChildren, child.id, {
        relationToPartner1: child.relationToPartner2,
        relationToPartner2: child.relationToPartner1,
      });
    }
  }
};
