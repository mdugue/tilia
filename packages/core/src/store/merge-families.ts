import {
  citationLinks,
  events,
  families,
  familyChildren,
  familyPartners,
  mediaLinks,
  researchNotes,
} from "../schema";
import type { ParentRelation, TargetKind } from "../schema";
import { targetKey } from "../snapshot/types";
import type { Family, FamilyChild, TreeSnapshot } from "../snapshot/types";
import { extensionsTakingIn, identitiesOf } from "./merge";
import type { Tx } from "./tx";

/*
 * Two records of the same union become one (D-120). A couple is one family
 * in Urahn, as in GEDCOM: a divorce and a second wedding are events of that
 * one family. Children, events, citations, notes and media of the family
 * that goes move to the one that stays; only what would then exist twice
 * is dropped. Two weddings stay two weddings until the user decides.
 */

type Slot = 1 | 2;

const SLOTS: readonly Slot[] = [1, 2];

const otherSlot = (slot: Slot): Slot => (slot === 1 ? 2 : 1);

const asSlot = (value: number): Slot | null =>
  value === 1 || value === 2 ? value : null;

/** The persons of a family's partner places, by place. */
const partnerMap = (
  snapshot: TreeSnapshot,
  familyId: string
): Map<Slot, string> => {
  const map = new Map<Slot, string>();
  for (const partner of snapshot.partnersByFamily.get(familyId) ?? []) {
    const slot = asSlot(partner.slot);
    if (slot) {
      map.set(slot, partner.personId);
    }
  }
  return map;
};

const childIds = (snapshot: TreeSnapshot, familyId: string): Set<string> =>
  new Set(
    (snapshot.childrenByFamily.get(familyId) ?? []).map(
      (child) => child.childId
    )
  );

/** The families in which both persons are partners, oldest first. */
export const familiesOfCouple = (
  snapshot: TreeSnapshot,
  firstId: string,
  secondId: string
): string[] => {
  if (firstId === secondId) {
    return [];
  }
  const ofSecond = new Set(snapshot.familiesByPartner.get(secondId));
  return (snapshot.familiesByPartner.get(firstId) ?? [])
    .filter((familyId) => ofSecond.has(familyId))
    .toSorted();
};

/**
 * Whether `mergeFamilies` takes these two: both exist, they are two,
 * together they have at most two partners, and nobody is a partner in one
 * and a child in the other (they would become their own parent).
 */
export const canMergeFamilies = (
  snapshot: TreeSnapshot,
  keepId: string,
  otherId: string
): boolean => canMergeAll(snapshot, keepId, [otherId]);

const canMergeAll = (
  snapshot: TreeSnapshot,
  keepId: string,
  otherIds: readonly string[]
): boolean => {
  const ids = [keepId, ...otherIds];
  if (
    new Set(ids).size !== ids.length ||
    !ids.every((id) => snapshot.families.has(id))
  ) {
    return false;
  }
  const partners = new Set(
    ids.flatMap((id) => [...partnerMap(snapshot, id).values()])
  );
  if (partners.size > SLOTS.length) {
    return false;
  }
  const children = new Set(ids.flatMap((id) => [...childIds(snapshot, id)]));
  return ![...partners].some((personId) => children.has(personId));
};

/**
 * Where the partner places of the family that goes land in the one that
 * stays: a partner both share keeps theirs, a partner only the other has
 * takes a free place. The result is always one of the two orders, so each
 * child's relation to a place can follow its parent.
 */
const placeMapping = (
  keep: Map<Slot, string>,
  other: Map<Slot, string>
): Map<Slot, Slot> => {
  const taken = new Map(keep);
  const mapping = new Map<Slot, Slot>();
  for (const [slot, personId] of other) {
    const shared = SLOTS.find((place) => taken.get(place) === personId);
    if (shared) {
      mapping.set(slot, shared);
    }
  }
  for (const [slot, personId] of other) {
    if (!mapping.has(slot)) {
      const free = SLOTS.find(
        (place) => !taken.has(place) && ![...mapping.values()].includes(place)
      );
      if (free) {
        mapping.set(slot, free);
        taken.set(free, personId);
      }
    }
  }
  const swapped = [...mapping].some(([from, to]) => from !== to);
  for (const slot of SLOTS) {
    if (!mapping.has(slot)) {
      mapping.set(slot, swapped ? otherSlot(slot) : slot);
    }
  }
  return mapping;
};

const relationsAfter = (
  child: FamilyChild,
  mapping: Map<Slot, Slot>
): { relationToPartner1: ParentRelation; relationToPartner2: ParentRelation } =>
  mapping.get(1) === 1
    ? {
        relationToPartner1: child.relationToPartner1,
        relationToPartner2: child.relationToPartner2,
      }
    : {
        relationToPartner1: child.relationToPartner2,
        relationToPartner2: child.relationToPartner1,
      };

/** What the family that stays holds, as each merged family adds to it. */
interface Kept {
  familyId: string;
  partners: Map<Slot, string>;
  /** Child person → row id. */
  childRows: Map<string, string>;
  sortOrder: number;
  /** Target key → citations already linked there. */
  cited: Map<string, Set<string>>;
  media: Set<string>;
  identities: string[];
  extensions: Family["extensions"];
  type: Family["type"];
}

const keptOf = (snapshot: TreeSnapshot, keep: Family): Kept => {
  const children = snapshot.childrenByFamily.get(keep.id) ?? [];
  return {
    childRows: new Map(children.map((child) => [child.childId, child.id])),
    cited: new Map(),
    extensions: keep.extensions,
    familyId: keep.id,
    identities: [],
    media: new Set(
      (snapshot.mediaLinksByTarget.get(targetKey("family", keep.id)) ?? []).map(
        (link) => link.mediaId
      )
    ),
    partners: partnerMap(snapshot, keep.id),
    sortOrder: Math.max(-1, ...children.map((child) => child.sortOrder)) + 1,
    type: keep.type,
  };
};

const citedAt = (
  snapshot: TreeSnapshot,
  kept: Kept,
  kind: TargetKind,
  id: string
): Set<string> => {
  const key = targetKey(kind, id);
  let cited = kept.cited.get(key);
  if (!cited) {
    cited = new Set(
      (snapshot.citationLinksByTarget.get(key) ?? []).map(
        (link) => link.citationId
      )
    );
    kept.cited.set(key, cited);
  }
  return cited;
};

/** Moves the citations of one row to another; one already there stays. */
const moveCitationsTo = (
  tx: Tx,
  snapshot: TreeSnapshot,
  kept: Kept,
  kind: TargetKind,
  fromId: string,
  toId: string
): void => {
  const cited = citedAt(snapshot, kept, kind, toId);
  for (const link of snapshot.citationLinksByTarget.get(
    targetKey(kind, fromId)
  ) ?? []) {
    if (cited.has(link.citationId)) {
      tx.remove(citationLinks, link.id);
    } else {
      cited.add(link.citationId);
      tx.update(citationLinks, link.id, { targetId: toId });
    }
  }
};

const movePartners = (
  tx: Tx,
  snapshot: TreeSnapshot,
  kept: Kept,
  otherId: string,
  mapping: Map<Slot, Slot>
): void => {
  for (const partner of snapshot.partnersByFamily.get(otherId) ?? []) {
    const from = asSlot(partner.slot);
    const slot = (from && mapping.get(from)) ?? 1;
    if (kept.partners.get(slot) === partner.personId) {
      tx.remove(familyPartners, partner.id);
    } else {
      kept.partners.set(slot, partner.personId);
      tx.update(familyPartners, partner.id, {
        familyId: kept.familyId,
        slot,
      });
    }
  }
};

const moveChildren = (
  tx: Tx,
  snapshot: TreeSnapshot,
  kept: Kept,
  otherId: string,
  mapping: Map<Slot, Slot>
): void => {
  for (const child of snapshot.childrenByFamily.get(otherId) ?? []) {
    const keptRow = kept.childRows.get(child.childId);
    if (keptRow) {
      // The citations of the parentage stay, at the row that is kept.
      moveCitationsTo(tx, snapshot, kept, "family_child", child.id, keptRow);
      tx.remove(familyChildren, child.id);
    } else {
      kept.childRows.set(child.childId, child.id);
      tx.update(familyChildren, child.id, {
        familyId: kept.familyId,
        sortOrder: kept.sortOrder,
        ...relationsAfter(child, mapping),
      });
      kept.sortOrder += 1;
    }
  }
};

const moveFamilyLinks = (
  tx: Tx,
  snapshot: TreeSnapshot,
  kept: Kept,
  otherId: string
): void => {
  const from = targetKey("family", otherId);
  moveCitationsTo(tx, snapshot, kept, "family", otherId, kept.familyId);
  for (const link of snapshot.mediaLinksByTarget.get(from) ?? []) {
    if (kept.media.has(link.mediaId)) {
      tx.remove(mediaLinks, link.id);
    } else {
      kept.media.add(link.mediaId);
      tx.update(mediaLinks, link.id, { targetId: kept.familyId });
    }
  }
  for (const note of snapshot.notesByTarget.get(from) ?? []) {
    tx.update(researchNotes, note.id, { targetId: kept.familyId });
  }
};

const takeIn = (
  tx: Tx,
  snapshot: TreeSnapshot,
  kept: Kept,
  other: Family
): void => {
  const mapping = placeMapping(kept.partners, partnerMap(snapshot, other.id));
  movePartners(tx, snapshot, kept, other.id, mapping);
  moveChildren(tx, snapshot, kept, other.id, mapping);
  for (const event of snapshot.eventsByFamily.get(other.id) ?? []) {
    tx.update(events, event.id, { familyId: kept.familyId });
  }
  moveFamilyLinks(tx, snapshot, kept, other.id);
  kept.identities.push(...identitiesOf(other));
  kept.extensions = extensionsTakingIn(
    { extensions: kept.extensions, id: kept.familyId },
    [],
    other.extensions
  );
  if (kept.type === "unknown") {
    kept.type = other.type;
  }
  tx.remove(families, other.id);
};

/**
 * Merges the families `otherIds` into `keepId` as one undoable change.
 * Only row updates and removals, so it works on an edit page's draft too.
 */
export const mergeFamilies = (
  tx: Tx,
  snapshot: TreeSnapshot,
  keepId: string,
  otherIds: readonly string[]
): void => {
  const keep = snapshot.families.get(keepId);
  if (!keep || otherIds.length === 0) {
    throw new Error("mergeFamilies needs a family and others to take in");
  }
  if (!canMergeAll(snapshot, keepId, otherIds)) {
    throw new Error("mergeFamilies needs families that can be one");
  }
  const kept = keptOf(snapshot, keep);
  for (const otherId of otherIds) {
    const other = snapshot.families.get(otherId);
    if (other) {
      takeIn(tx, snapshot, kept, other);
    }
  }
  tx.update(families, keepId, {
    extensions: extensionsTakingIn(
      { extensions: kept.extensions, id: keep.id, uid: keep.uid },
      kept.identities,
      null
    ),
    type: kept.type,
  });
};

/**
 * Merges every family of a couple into the oldest one, as one change.
 * Returns the family that stays, or `null` when the two have fewer than
 * two families.
 */
export const mergeCoupleFamilies = (
  tx: Tx,
  snapshot: TreeSnapshot,
  firstId: string,
  secondId: string
): string | null => {
  const [keepId, ...others] = familiesOfCouple(snapshot, firstId, secondId);
  if (!keepId || others.length === 0) {
    return null;
  }
  mergeFamilies(tx, snapshot, keepId, others);
  return keepId;
};
