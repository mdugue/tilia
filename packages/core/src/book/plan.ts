import { ahnentafel } from "../kinship";
import { isTreatedAsLiving } from "../snapshot";
import type { TreeSnapshot } from "../snapshot";

export interface BookEntry {
  /** Kekulé number: 1 the person the book is for, 2n the father of n. */
  number: number;
  personId: string;
  /** The person already has an entry under this smaller number (implex). */
  seeNumber?: number;
  /** Living: only the name and the year of birth are shown. */
  living: boolean;
}

export interface BookChapter {
  /** 1 = the person the book is for, 2 = parents, 3 = grandparents. */
  generation: number;
  entries: BookEntry[];
}

export interface BookPlan {
  rootId: string;
  chapters: BookChapter[];
  /** Number per person (the first one where a person stands twice). */
  numberOf: (personId: string) => number | undefined;
  personCount: number;
}

export const MAX_BOOK_GENERATIONS = 10;

/**
 * An ancestor book: one chapter per generation, the persons in it by
 * Kekulé number. A person who stands at several numbers (pedigree
 * collapse) is told once and referred to after.
 */
export const planAncestorBook = (
  snapshot: TreeSnapshot,
  rootId: string,
  generations: number
): BookPlan => {
  const depth = Math.max(1, Math.min(generations, MAX_BOOK_GENERATIONS));
  const table = ahnentafel(snapshot, rootId, depth - 1);
  const first = new Map<string, number>();
  const chapters: BookChapter[] = [];
  for (let generation = 1; generation <= depth; generation += 1) {
    const start = 2 ** (generation - 1);
    const entries: BookEntry[] = [];
    for (let number = start; number < start * 2; number += 1) {
      const personId = table[number];
      if (!personId) {
        continue;
      }
      const seen = first.get(personId);
      if (seen === undefined) {
        first.set(personId, number);
      }
      entries.push({
        living: isTreatedAsLiving(snapshot, personId),
        number,
        personId,
        ...(seen === undefined ? {} : { seeNumber: seen }),
      });
    }
    if (entries.length > 0) {
      chapters.push({ entries, generation });
    }
  }
  return {
    chapters,
    numberOf: (personId) => first.get(personId),
    personCount: first.size,
    rootId,
  };
};

const isTold = (entry: BookEntry): boolean =>
  !(entry.living || entry.seeNumber);

/**
 * Who tells a marriage: in a pair of parents in the book (father 2n,
 * mother 2n + 1, both told) the father's life tells the marriage and the
 * children, and the mother's says only whom she married. Returns, for each
 * such mother, her husband.
 */
export const marriagesToldBy = (plan: BookPlan): Map<string, string> => {
  const byNumber = new Map<number, BookEntry>();
  for (const chapter of plan.chapters) {
    for (const entry of chapter.entries) {
      byNumber.set(entry.number, entry);
    }
  }
  const toldBy = new Map<string, string>();
  for (const entry of byNumber.values()) {
    const husband = byNumber.get(entry.number - 1);
    const isMother = entry.number > 1 && entry.number % 2 === 1;
    if (isMother && husband && isTold(entry) && isTold(husband)) {
      toldBy.set(entry.personId, husband.personId);
    }
  }
  return toldBy;
};
