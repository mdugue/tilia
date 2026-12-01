import type { AhnentafelSlots, ImplexMark } from "./types";

const HALF = 2;

/** The slot of the child: a father at 2n and a mother at 2n + 1 lead to n. */
export const childSlot = (sosa: number): number => Math.floor(sosa / HALF);

/** Sosa numbers per person, for persons that fill at least one slot. */
export const occurrencesOf = (
  slots: AhnentafelSlots
): Map<string, number[]> => {
  const occurrences = new Map<string, number[]>();
  for (const [sosa, personId] of slots.entries()) {
    if (personId !== null && sosa > 0) {
      const list = occurrences.get(personId) ?? [];
      list.push(sosa);
      occurrences.set(personId, list);
    }
  }
  return occurrences;
};

const isPrimary = (slots: AhnentafelSlots, positions: number[]): boolean => {
  const children = new Set(
    positions.map((sosa) => slots[childSlot(sosa)] ?? null)
  );
  return children.size > 1;
};

/**
 * Pedigree collapse: every slot whose person occurs more than once, keyed
 * by Sosa number. Groups are numbered in order of first occurrence.
 */
export const computeImplex = (
  slots: AhnentafelSlots
): Map<number, ImplexMark> => {
  const marks = new Map<number, ImplexMark>();
  let group = 0;
  for (const positions of occurrencesOf(slots).values()) {
    if (positions.length > 1) {
      const primary = isPrimary(slots, positions);
      for (const sosa of positions) {
        marks.set(sosa, { group, occurrences: positions.length, primary });
      }
      group += 1;
    }
  }
  return marks;
};

export interface ImplexSummary {
  /** Filled ancestor slots (root excluded). */
  known: number;
  /** Different persons among them. */
  distinct: number;
  /** Share of filled slots that repeat an ancestor, 0–100. */
  percent: number;
}

const PERCENT = 100;

export const summarizeImplex = (slots: AhnentafelSlots): ImplexSummary => {
  const ancestors = slots
    .slice(HALF)
    .filter((personId): personId is string => personId !== null);
  const known = ancestors.length;
  const distinct = new Set(ancestors).size;
  return {
    distinct,
    known,
    percent: known === 0 ? 0 : ((known - distinct) / known) * PERCENT,
  };
};
