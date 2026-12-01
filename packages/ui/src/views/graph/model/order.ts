import type { TreeSnapshot } from "@tilia/core";

import type { Selection } from "./select";
import type { GraphUnion } from "./types";

const EMPTY: readonly never[] = [];

interface Placer {
  snapshot: TreeSnapshot;
  selection: Selection;
  /** Persons per generation, left to right. */
  rows: Map<number, string[]>;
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
  if (row) {
    row.push(personId);
  } else {
    placer.rows.set(visit.rank, [personId]);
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
  for (const child of placer.snapshot.childrenByFamily.get(familyId) ?? EMPTY) {
    placeRow(placer, child.childId);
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

const personsByRank = (selection: Selection): Map<number, string[]> => {
  const result = new Map<number, string[]>();
  for (const [personId, visit] of selection.visits) {
    const list = result.get(visit.rank);
    if (list) {
      list.push(personId);
    } else {
      result.set(visit.rank, [personId]);
    }
  }
  return result;
};

const placeRank = (placer: Placer, rank: number, members: string[]): void => {
  for (const personId of members) {
    placeRow(placer, personId);
  }
  const row = placer.rows.get(rank) ?? [];
  // The row can grow while it is walked; the iterator picks that up.
  for (const personId of row) {
    for (const familyId of shownUnionsOf(placer, personId)) {
      placeChildrenOfUnion(placer, familyId);
    }
  }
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
  const placer: Placer = {
    ancestryDone: new Set(),
    placed: new Set(),
    rows: new Map(),
    selection,
    snapshot,
    unionsDone: new Set(),
  };
  placeAncestry(placer, focusId);
  const byRank = personsByRank(selection);
  const ranks = [...byRank.keys()].toSorted((a, b) => a - b);
  for (const rank of ranks) {
    placeRank(placer, rank, byRank.get(rank) ?? []);
  }
  return ranks.flatMap((rank) => placer.rows.get(rank) ?? []);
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
