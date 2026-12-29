import type { ParentRelation, Sex } from "../schema";
import type {
  FamilyChild,
  FamilyPartner,
  TreeSnapshot,
} from "../snapshot/types";
import type { ImplexGeneration } from "./types";

/** 2^21 slots; deeper charts are clamped to keep the array bounded. */
export const MAX_AHNENTAFEL_GENERATIONS = 20;

/** A birth link weighs most, an unknown one less, any other nothing. */
const BIRTH_WEIGHT: Partial<Record<ParentRelation, number>> = {
  biological: 2,
  unknown: 1,
};

const biologicalCount = (link: FamilyChild): number =>
  (BIRTH_WEIGHT[link.relationToPartner1] ?? 0) +
  (BIRTH_WEIGHT[link.relationToPartner2] ?? 0);

/**
 * The family a person's ancestors are taken from: the first child link
 * with the most biological relations, so a family the person grew up in
 * as a step-child yields to the one they were born into.
 */
export const ancestralFamilyId = (
  snapshot: TreeSnapshot,
  personId: string
): string | null => {
  let best: FamilyChild | undefined;
  let bestCount = -1;
  for (const link of snapshot.familiesByChild.get(personId) ?? []) {
    const count = biologicalCount(link);
    if (count > bestCount) {
      best = link;
      bestCount = count;
    }
  }
  return best?.familyId ?? null;
};

interface ParentSlots {
  /** Even Sosa number ("father" slot). */
  even: string | null;
  /** Odd Sosa number ("mother" slot). */
  odd: string | null;
}

const sexOf = (snapshot: TreeSnapshot, partner: FamilyPartner) =>
  snapshot.persons.get(partner.personId)?.sex ?? "U";

const SECOND_SLOT = 2;

const loneParent = (
  snapshot: TreeSnapshot,
  partner: FamilyPartner
): ParentSlots => {
  const sex = sexOf(snapshot, partner);
  const odd = sex === "F" || (sex !== "M" && partner.slot === SECOND_SLOT);
  return odd
    ? { even: null, odd: partner.personId }
    : { even: partner.personId, odd: null };
};

/**
 * Whether the first of two partners stands second, by their sexes: the man
 * takes the even number and the left side, the woman the other; when that does
 * not decide it (same or unknown sexes) they stay in their order.
 */
export const standsSecond = (
  firstSex: Sex | undefined,
  secondSex: Sex | undefined
): boolean => {
  if (firstSex === secondSex) {
    return false;
  }
  if (firstSex === "M" || secondSex === "M") {
    return secondSex === "M";
  }
  return firstSex === "F";
};

/**
 * The partners of a family in the order every tree shows them: whoever has
 * the even number, the father, comes first, so nobody changes sides from one
 * picture to the next.
 */
export const partnersInOrder = (
  snapshot: TreeSnapshot,
  familyId: string
): readonly FamilyPartner[] => {
  const partners = snapshot.partnersByFamily.get(familyId) ?? [];
  const [first, second] = partners;
  return first &&
    second &&
    standsSecond(sexOf(snapshot, first), sexOf(snapshot, second))
    ? [second, first]
    : partners;
};

const parentSlots = (snapshot: TreeSnapshot, personId: string): ParentSlots => {
  const familyId = ancestralFamilyId(snapshot, personId);
  const [first, second] =
    familyId === null ? [] : partnersInOrder(snapshot, familyId);
  if (!first) {
    return { even: null, odd: null };
  }
  if (!second) {
    return loneParent(snapshot, first);
  }
  return { even: first.personId, odd: second.personId };
};

const clampGenerations = (generations: number): number =>
  Math.max(0, Math.min(Math.floor(generations), MAX_AHNENTAFEL_GENERATIONS));

/**
 * Ancestor table indexed by Sosa / Kekulé number: index 0 is unused (`null`),
 * 1 is the root, 2n the "father" slot and 2n + 1 the "mother" slot of n.
 * `generations` counts ancestor generations (1 = parents) and is clamped to
 * `MAX_AHNENTAFEL_GENERATIONS`. The same person may occur at several indices
 * (implex). Bounded by `generations`, hence safe against cyclic data.
 */
export const ahnentafel = (
  snapshot: TreeSnapshot,
  rootId: string,
  generations: number
): (string | null)[] => {
  const size = 2 ** (clampGenerations(generations) + 1);
  const table: (string | null)[] = Array.from({ length: size }, () => null);
  if (!snapshot.persons.has(rootId)) {
    return table;
  }
  table[1] = rootId;
  for (let index = 1; index * 2 < size; index += 1) {
    const personId = table[index];
    if (personId !== null && personId !== undefined) {
      const slots = parentSlots(snapshot, personId);
      table[index * 2] = slots.even;
      table[index * 2 + 1] = slots.odd;
    }
  }
  return table;
};

/** Pedigree collapse ("Ahnenschwund") per ancestor generation, from 1. */
export const implexStats = (
  snapshot: TreeSnapshot,
  rootId: string,
  generations: number
): ImplexGeneration[] => {
  const depth = clampGenerations(generations);
  const table = ahnentafel(snapshot, rootId, depth);
  const stats: ImplexGeneration[] = [];
  for (let generation = 1; generation <= depth; generation += 1) {
    const possible = 2 ** generation;
    const known = table
      .slice(possible, possible * 2)
      .filter((personId) => personId !== null);
    stats.push({
      distinct: new Set(known).size,
      generation,
      known: known.length,
      possible,
    });
  }
  return stats;
};
