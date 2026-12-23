import { events, families, familyChildren, familyPartners } from "../schema";
import type { ParentRelation } from "../schema";
import type { Family, FamilyChild, TreeSnapshot } from "../snapshot/types";
import { ChildTies } from "./child-ties";
import type { TieAnswer, TieClash } from "./child-ties";
import { recordAction } from "./draft";
import { extensionsTakingIn, identitiesOf } from "./merge";
import { childForBoth, LinkMover, saysAll } from "./merge-links";
import type { Slot } from "./merge-links";
import type { Tx } from "./tx";

/*
 * Two records of the same union become one (D-120). A couple is one family
 * in Urahn, as in GEDCOM: a divorce and a second wedding are events of that
 * one family. Children, events, citations, notes and media of the family
 * that goes move to the one that stays; what would then exist twice
 * becomes one (`merge-links.ts`). Two weddings stay two weddings until the
 * user decides.
 */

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
  /** Child person → their row, and the places it said a relation to. */
  childRows: Map<string, { places: ReadonlySet<Slot>; row: FamilyChild }>;
  sortOrder: number;
  links: LinkMover;
  identities: string[];
  extensions: Family["extensions"];
  type: Family["type"];
}

const keptOf = (tx: Tx, snapshot: TreeSnapshot, keep: Family): Kept => {
  const children = snapshot.childrenByFamily.get(keep.id) ?? [];
  const partners = partnerMap(snapshot, keep.id);
  const places = new Set(partners.keys());
  return {
    childRows: new Map(children.map((row) => [row.childId, { places, row }])),
    extensions: keep.extensions,
    familyId: keep.id,
    identities: [],
    links: new LinkMover(tx, snapshot),
    partners,
    sortOrder: Math.max(-1, ...children.map((child) => child.sortOrder)) + 1,
    type: keep.type,
  };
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
  mapping: Map<Slot, Slot>,
  ties: ChildTies
): void => {
  const places = new Set(
    [...partnerMap(snapshot, otherId).keys()].flatMap(
      (slot) => mapping.get(slot) ?? []
    )
  );
  for (const child of snapshot.childrenByFamily.get(otherId) ?? []) {
    const moved = { ...child, ...relationsAfter(child, mapping) };
    const there = kept.childRows.get(child.childId);
    if (there) {
      // What hangs on the parentage stays, at the row that is kept.
      kept.links.all("family_child", child.id, there.row.id);
      const both = childForBoth(
        there.row,
        moved,
        (slot, first, second) => {
          const parentId = kept.partners.get(slot);
          return parentId
            ? ties.settle(child.childId, parentId, first, second)
            : first;
        },
        { kept: there.places, other: places }
      );
      kept.childRows.set(child.childId, {
        places: new Set([...there.places, ...places]),
        row: { ...there.row, ...both },
      });
      if (!saysAll(there.row, both)) {
        tx.update(familyChildren, there.row.id, both);
      }
      tx.remove(familyChildren, child.id);
    } else {
      kept.childRows.set(child.childId, { places, row: moved });
      tx.update(familyChildren, child.id, {
        familyId: kept.familyId,
        relationToPartner1: moved.relationToPartner1,
        relationToPartner2: moved.relationToPartner2,
        sortOrder: kept.sortOrder,
      });
      kept.sortOrder += 1;
    }
  }
};

const takeIn = (
  tx: Tx,
  snapshot: TreeSnapshot,
  kept: Kept,
  other: Family,
  ties: ChildTies
): void => {
  const mapping = placeMapping(kept.partners, partnerMap(snapshot, other.id));
  movePartners(tx, snapshot, kept, other.id, mapping);
  moveChildren(tx, snapshot, kept, other.id, mapping, ties);
  for (const event of snapshot.eventsByFamily.get(other.id) ?? []) {
    tx.update(events, event.id, { familyId: kept.familyId });
  }
  kept.links.all("family", other.id, kept.familyId);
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
  otherIds: readonly string[],
  ties = new ChildTies()
): void => {
  const keep = snapshot.families.get(keepId);
  if (!keep || otherIds.length === 0) {
    throw new Error("mergeFamilies needs a family and others to take in");
  }
  if (!canMergeAll(snapshot, keepId, otherIds)) {
    throw new Error("mergeFamilies needs families that can be one");
  }
  const kept = keptOf(tx, snapshot, keep);
  for (const otherId of otherIds) {
    const other = snapshot.families.get(otherId);
    if (other) {
      takeIn(tx, snapshot, kept, other, ties);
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

/** Where the families say different things about a child, before merging. */
export const tieClashesOf = (
  snapshot: TreeSnapshot,
  keepId: string,
  otherIds: readonly string[]
): TieClash[] => {
  if (otherIds.length === 0 || !canMergeAll(snapshot, keepId, otherIds)) {
    return [];
  }
  const ties = new ChildTies();
  recordAction((tx) => {
    mergeFamilies(tx, snapshot, keepId, otherIds, ties);
  }, 0);
  return ties.clashes;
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
  secondId: string,
  answers: readonly TieAnswer[] = []
): string | null => {
  const [keepId, ...others] = familiesOfCouple(snapshot, firstId, secondId);
  if (!keepId || others.length === 0) {
    return null;
  }
  mergeFamilies(tx, snapshot, keepId, others, new ChildTies(answers));
  return keepId;
};
