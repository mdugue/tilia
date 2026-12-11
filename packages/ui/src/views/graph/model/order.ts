import { orderByKey } from "@urahn/core";
import type { TreeSnapshot } from "@urahn/core";

import type { Selection } from "./select";
import { EMPTY } from "./types";
import type { GraphUnion } from "./types";

/**
 * Persons placed together in a row: the children of one union with the
 * partners that came along, or a person placed on their own.
 */
interface Block {
  /** The union whose children these are. */
  familyId: string | null;
  ids: string[];
}

interface Placer {
  snapshot: TreeSnapshot;
  selection: Selection;
  /** Blocks per generation, left to right. */
  rows: Map<number, Block[]>;
  /** The block that persons of a generation are added to right now. */
  open: Map<number, Block>;
  placed: Set<string>;
  /** Unions whose children have been placed. */
  unionsDone: Set<string>;
  ancestryDone: Set<string>;
}

interface PartnerRef {
  personId: string;
  /** The partner sits in the lower slot, i.e. to the left. */
  before: boolean;
}

const append = (placer: Placer, personId: string): boolean => {
  const visit = placer.selection.visits.get(personId);
  if (!visit || placer.placed.has(personId)) {
    return false;
  }
  placer.placed.add(personId);
  const row = placer.rows.get(visit.rank);
  const open = placer.open.get(visit.rank);
  if (open) {
    open.ids.push(personId);
  } else {
    row?.push({ familyId: null, ids: [personId] });
  }
  return true;
};

const shownUnionsOf = (placer: Placer, personId: string): string[] =>
  (placer.snapshot.familiesByPartner.get(personId) ?? EMPTY).filter(
    (familyId) => placer.selection.families.has(familyId)
  );

const unplacedPartners = (placer: Placer, personId: string): PartnerRef[] => {
  const result: PartnerRef[] = [];
  for (const familyId of shownUnionsOf(placer, personId)) {
    const partners = placer.snapshot.partnersByFamily.get(familyId) ?? EMPTY;
    const ownSlot =
      partners.find((partner) => partner.personId === personId)?.slot ?? 0;
    for (const partner of partners) {
      const open =
        partner.personId !== personId &&
        placer.selection.visits.has(partner.personId) &&
        !placer.placed.has(partner.personId);
      if (open) {
        result.push({
          before: partner.slot < ownSlot,
          personId: partner.personId,
        });
      }
    }
  }
  return result;
};

/** A person followed by the partners that are not placed yet. */
const appendChain = (placer: Placer, personId: string): void => {
  if (!append(placer, personId)) {
    return;
  }
  for (const partner of unplacedPartners(placer, personId)) {
    appendChain(placer, partner.personId);
  }
};

/**
 * Places a person next to their partners: slot 1 left of slot 2, and a
 * person with several unions between the first partner and the others.
 */
const placeRow = (placer: Placer, personId: string): void => {
  if (placer.placed.has(personId) || !placer.selection.visits.has(personId)) {
    return;
  }
  const partners = unplacedPartners(placer, personId);
  const [first] = partners;
  if (first && (partners.length > 1 || first.before)) {
    for (const other of unplacedPartners(placer, first.personId)) {
      if (other.personId !== personId) {
        append(placer, other.personId);
      }
    }
    append(placer, first.personId);
  }
  appendChain(placer, personId);
};

const placeChildrenOfUnion = (placer: Placer, familyId: string): void => {
  if (placer.unionsDone.has(familyId)) {
    return;
  }
  placer.unionsDone.add(familyId);
  const children = placer.snapshot.childrenByFamily.get(familyId) ?? EMPTY;
  const rank = children
    .map((child) => placer.selection.visits.get(child.childId)?.rank)
    .find((value) => value !== undefined);
  if (rank === undefined) {
    return;
  }
  const block: Block = { familyId, ids: [] };
  const before = placer.open.get(rank);
  placer.rows.get(rank)?.push(block);
  placer.open.set(rank, block);
  for (const child of children) {
    placeRow(placer, child.childId);
  }
  if (before) {
    placer.open.set(rank, before);
  } else {
    placer.open.delete(rank);
  }
};

/**
 * Pedigree order: the ancestors of slot 1 left of those of slot 2, then
 * each sibling group in family (birth) order.
 */
const placeAncestry = (placer: Placer, personId: string): void => {
  if (placer.ancestryDone.has(personId)) {
    return;
  }
  placer.ancestryDone.add(personId);
  for (const link of placer.snapshot.familiesByChild.get(personId) ?? EMPTY) {
    if (
      placer.selection.families.has(link.familyId) &&
      !placer.unionsDone.has(link.familyId)
    ) {
      for (const partner of placer.snapshot.partnersByFamily.get(
        link.familyId
      ) ?? EMPTY) {
        placeAncestry(placer, partner.personId);
      }
      placeChildrenOfUnion(placer, link.familyId);
    }
  }
  placeRow(placer, personId);
};

const placeRank = (placer: Placer, rank: number): void => {
  for (const [personId, visit] of placer.selection.visits) {
    if (visit.rank === rank) {
      placeRow(placer, personId);
    }
  }
  // The row can grow while it is walked; the iterators pick that up.
  for (const block of placer.rows.get(rank) ?? EMPTY) {
    for (const personId of block.ids) {
      for (const familyId of shownUnionsOf(placer, personId)) {
        placeChildrenOfUnion(placer, familyId);
      }
    }
  }
};

/** Where the parents of a block stand in the row above, if they do. */
const parentPlace =
  (snapshot: TreeSnapshot, above: ReadonlyMap<string, number>) =>
  (block: Block): number | null => {
    if (block.familyId === null) {
      return null;
    }
    const places = (
      snapshot.partnersByFamily.get(block.familyId) ?? EMPTY
    ).flatMap((partner) => above.get(partner.personId) ?? []);
    return places.length > 0 ? Math.min(...places) : null;
  };

/**
 * Puts the children of each union below their parents. The line of the
 * focus person is placed first so that its ancestors stand in pedigree
 * order, which would leave the focus and their siblings at the left of
 * their row even where their parents stand further right, and the lines
 * to their cousins would cross. So each row's blocks follow the place of
 * their parents in the row above; a block without parents there keeps
 * its place.
 */
const underParents = (placer: Placer, ranks: readonly number[]): string[][] => {
  const rows: string[][] = [];
  let above = new Map<string, number>();
  for (const rank of ranks) {
    const blocks = orderByKey(
      placer.rows.get(rank) ?? [],
      parentPlace(placer.snapshot, above)
    );
    const row = blocks.flatMap((block) => block.ids);
    above = new Map(row.map((personId, index) => [personId, index]));
    rows.push(row);
  }
  return rows;
};

/**
 * Person ids generation by generation, left to right. ELK keeps this model
 * order, so it decides who stands next to whom: partners adjacent, siblings
 * in family order, children in the order of their parents.
 */
export const orderPersons = (
  snapshot: TreeSnapshot,
  selection: Selection,
  focusId: string
): string[] => {
  const ranks = [
    ...new Set([...selection.visits.values()].map((visit) => visit.rank)),
  ].toSorted((a, b) => a - b);
  const placer: Placer = {
    ancestryDone: new Set(),
    open: new Map(),
    placed: new Set(),
    rows: new Map(ranks.map((rank) => [rank, []])),
    selection,
    snapshot,
    unionsDone: new Set(),
  };
  placeAncestry(placer, focusId);
  for (const rank of ranks) {
    placeRank(placer, rank);
  }
  return underParents(placer, ranks).flat();
};

/** Where a union stands in its row: at its left-most partner (or child). */
const anchorOf = (
  union: GraphUnion,
  position: ReadonlyMap<string, number>
): number => {
  const members =
    union.partnerIds.length > 0 ? union.partnerIds : union.childIds;
  return Math.min(...members.map((id) => position.get(id) ?? 0));
};

/**
 * Sorts unions row by row and within a row by where they stand, given
 * the place of every person node in the model order. A stable sort keeps
 * unions that stand at the same person in the order they had.
 */
export const byRow =
  (position: ReadonlyMap<string, number>) =>
  (a: GraphUnion, b: GraphUnion): number =>
    a.rank - b.rank || anchorOf(a, position) - anchorOf(b, position);
