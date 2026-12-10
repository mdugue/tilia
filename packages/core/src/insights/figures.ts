import { yearOf } from "../dates";
import { fromCanonical } from "../dates/canonical";
import { ahnentafel } from "../kinship/ahnentafel";
import { birthOf, deathOf } from "../snapshot/selectors";
import type { LifeEvent, TreeSnapshot } from "../snapshot/types";

/** How far back the overview looks for repeated ancestors. */
const IMPLEX_GENERATIONS = 10;
/** A family counts as large from this many children on. */
const LARGE_FAMILY = 4;
/** Fewer lifespans than this say nothing about an average. */
const AVERAGE_MIN_LIVES = 3;

/** A few numbers that describe a tree, for its overview. */
export interface TreeFigures {
  /** Generations from the home person to their earliest known ancestor. */
  generations: number;
  /**
   * The first generation of the home person's ancestors that is not
   * complete (1 = parents, 2 = grandparents), with its places filled; the
   * last complete one when the next is still empty.
   */
  ancestors: {
    generation: number;
    known: number;
    possible: number;
    personIds: string[];
  } | null;
  /** The home person's ancestors who stand in their tree more than once. */
  implex: { times: number; personIds: string[] } | null;
  longestLife: { personId: string; years: number } | null;
  averageLife: { years: number; lives: number } | null;
  earliest: { personId: string; year: number } | null;
  largestFamily: {
    familyId: string;
    children: number;
    partnerIds: string[];
  } | null;
}

const yearOfEvent = (event: LifeEvent | undefined): number | null =>
  event?.dateValue ? yearOf(fromCanonical(event.dateValue)) : null;

const lifeYears = (snapshot: TreeSnapshot, personId: string): number | null => {
  const born = yearOfEvent(birthOf(snapshot, personId));
  const died = yearOfEvent(deathOf(snapshot, personId));
  return born === null || died === null || died < born ? null : died - born;
};

/**
 * How far the home person's ancestry reaches in full: the first generation
 * with a gap, unless nobody of it is known yet, then the last whole one.
 */
const knownGeneration = (
  table: readonly (string | null)[]
): TreeFigures["ancestors"] => {
  let whole: TreeFigures["ancestors"] = null;
  for (let generation = 1; generation <= IMPLEX_GENERATIONS; generation += 1) {
    const possible = 2 ** generation;
    const filled = table
      .slice(possible, possible * 2)
      .filter((id) => id !== null);
    const found = {
      generation,
      known: filled.length,
      personIds: [...new Set(filled)],
      possible,
    };
    if (filled.length === possible) {
      whole = found;
    } else {
      return filled.length > 0 ? found : whole;
    }
  }
  return whole;
};

/** The deepest generation of the table that holds anyone. */
const depthOf = (table: readonly (string | null)[]): number => {
  let depth = 0;
  for (let index = 2; index < table.length; index += 1) {
    if (table[index]) {
      depth = Math.floor(Math.log2(index));
    }
  }
  return depth;
};

const homeFigures = (
  snapshot: TreeSnapshot,
  homeId: string | null
): Pick<TreeFigures, "ancestors" | "generations" | "implex"> => {
  if (!(homeId && snapshot.persons.has(homeId))) {
    return { ancestors: null, generations: 0, implex: null };
  }
  const table = ahnentafel(snapshot, homeId, IMPLEX_GENERATIONS);
  const places = new Map<string, number>();
  for (const id of table.slice(2)) {
    if (id) {
      places.set(id, (places.get(id) ?? 0) + 1);
    }
  }
  const repeated = [...places].filter(([, count]) => count > 1);
  return {
    ancestors: knownGeneration(table),
    generations: depthOf(table) + 1,
    implex:
      repeated.length > 0
        ? {
            personIds: repeated
              .toSorted((left, right) => right[1] - left[1])
              .map(([id]) => id),
            times: Math.max(...repeated.map(([, count]) => count)),
          }
        : null,
  };
};

const lifeFigures = (
  snapshot: TreeSnapshot
): Pick<TreeFigures, "averageLife" | "earliest" | "longestLife"> => {
  let longestLife: TreeFigures["longestLife"] = null;
  let earliest: TreeFigures["earliest"] = null;
  let total = 0;
  let lives = 0;
  for (const personId of snapshot.persons.keys()) {
    const years = lifeYears(snapshot, personId);
    if (years !== null) {
      total += years;
      lives += 1;
      if (!longestLife || years > longestLife.years) {
        longestLife = { personId, years };
      }
    }
    const born = yearOfEvent(birthOf(snapshot, personId));
    if (born !== null && (!earliest || born < earliest.year)) {
      earliest = { personId, year: born };
    }
  }
  return {
    averageLife:
      lives >= AVERAGE_MIN_LIVES
        ? { lives, years: Math.round(total / lives) }
        : null,
    earliest,
    longestLife,
  };
};

const largestFamilyOf = (
  snapshot: TreeSnapshot
): TreeFigures["largestFamily"] => {
  let largest: TreeFigures["largestFamily"] = null;
  for (const [familyId, children] of snapshot.childrenByFamily) {
    if (
      children.length >= LARGE_FAMILY &&
      (!largest || children.length > largest.children)
    ) {
      largest = {
        children: children.length,
        familyId,
        partnerIds: (snapshot.partnersByFamily.get(familyId) ?? [])
          .map((partner) => partner.personId)
          .filter((personId) => personId !== null),
      };
    }
  }
  return largest;
};

/**
 * Numbers worth a glance on the overview: how deep the tree reaches from
 * the home person, who stands in it twice, the longest and the average
 * life, the earliest trace and the largest family. A figure the tree
 * cannot tell is `null`.
 */
export const treeFigures = (
  snapshot: TreeSnapshot,
  homeId: string | null
): TreeFigures => ({
  ...homeFigures(snapshot, homeId),
  ...lifeFigures(snapshot),
  largestFamily: largestFamilyOf(snapshot),
});
