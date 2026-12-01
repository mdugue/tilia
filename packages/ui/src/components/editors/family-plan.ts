import {
  addChild,
  addFamily,
  addPartner,
  familyChildren,
  familyPartners,
} from "@tilia/core";
import type { FamilyType, TreeSnapshot, Tx } from "@tilia/core";

import type { NewPersonLink } from "../../state/ui";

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
      type?: FamilyType;
    }
  | { kind: "none"; reason: "family-full" | "already-linked" | "self" };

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
 * Adds `partnerId` to a specific union. A family holds at most two
 * partners, so a full one is refused.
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
    ? { familyId, kind: "fill-slot", slot }
    : { kind: "none", reason: "family-full" };
};

/**
 * A parent for `childId`. Fills the free slot of the given parent family,
 * or of the first parent family that still has one; otherwise the child
 * gets a further parent family (e.g. adoptive parents).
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
    const slot = freeSlotOf(snapshot, link.familyId);
    if (slot) {
      return { familyId: link.familyId, kind: "fill-slot", slot };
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
 * A child for `parentId`: into the given union, else into the parent's
 * only union, else into a new single-parent family.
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
  const [only] = unions;
  const target = familyId ?? (unions.length === 1 ? only : undefined);
  if (target) {
    return planChildOfFamily(snapshot, target, childId);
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
  /** A child for `personId`, optionally into one of its unions. */
  | { kind: "child"; personId: string; familyId?: string }
  /** A partner for a family, independent of any person. */
  | { kind: "family-partner"; familyId: string }
  /** A child for a family. */
  | { kind: "family-child"; familyId: string };

/** A relative somebody can add, in both ways: as a new person or a known one. */
export interface RelativeSlot {
  /** How a new person is linked in. */
  created: NewPersonLink;
  /** How an existing person is linked in. */
  existing: LinkRequest;
}

/** A parent of `childId` nobody has entered yet. */
export const missingParent = (childId: string): RelativeSlot => ({
  created: { childId, kind: "parent-of" },
  existing: { kind: "parent", personId: childId },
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
 */
export const applyFamilyPlan = (
  tx: Tx,
  plan: FamilyPlan,
  personId: string
): string | null => {
  if (plan.kind === "none") {
    return null;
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
    const familyId = addFamily(tx, {
      partner1Id: plan.partnerId,
      type: plan.type,
    });
    addChild(tx, familyId, personId);
    return familyId;
  }
  const familyId = addFamily(tx, {
    partner1Id: plan.partnerId ?? personId,
    partner2Id: plan.partnerId ? personId : null,
    type: plan.type,
  });
  if (plan.childId) {
    addChild(tx, familyId, plan.childId);
  }
  return familyId;
};

/** New `sortOrder` values after moving one child up or down. */
export const reorderChildren = (
  children: readonly { id: string; childId: string; sortOrder: number }[],
  childId: string,
  direction: -1 | 1
): { id: string; sortOrder: number }[] => {
  const order = [...children];
  const from = order.findIndex((child) => child.childId === childId);
  const to = from + direction;
  const moved = order[from];
  const swapped = order[to];
  if (!(moved && swapped)) {
    return [];
  }
  order[from] = swapped;
  order[to] = moved;
  return order
    .map((child, index) => ({ before: child.sortOrder, id: child.id, index }))
    .filter((entry) => entry.before !== entry.index)
    .map((entry) => ({ id: entry.id, sortOrder: entry.index }));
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

/** Puts another person into the slot of an existing partner. */
export const replacePartner = (
  tx: Tx,
  snapshot: TreeSnapshot,
  familyId: string,
  partnerRowId: string,
  personId: string
): boolean => {
  const partners = snapshot.partnersByFamily.get(familyId) ?? [];
  const current = partners.find((partner) => partner.id === partnerRowId);
  const taken = partners.some((partner) => partner.personId === personId);
  if (!current || taken) {
    return false;
  }
  tx.remove(familyPartners, current.id);
  addPartner(tx, familyId, personId, current.slot === 1 ? 1 : 2);
  return true;
};
