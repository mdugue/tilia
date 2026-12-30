import { collatorFor } from "../collator";
import { groupBy } from "../collections";
import { fromJdn } from "../dates";
import type { HistoricalDate } from "../dates";
import { ahnentafel } from "../kinship/ahnentafel";
import { todayAsJdn, yearOfJdn } from "../sanity/context";
import { outdatedRecordYearOf } from "../snapshot/living";
import {
  birthOf,
  deathOf,
  firstGivenName,
  isChildOfUnion,
  parentsOf,
  primaryName,
} from "../snapshot/selectors";
import type { TreeSnapshot } from "../snapshot/types";
import { ageOn, isAlive, yearOfEvent } from "./life";

/** How far back the overview looks for repeated ancestors. */
const IMPLEX_GENERATIONS = 10;
/** A family counts as large from this many children on. */
const LARGE_FAMILY = 4;
/** Fewer lifespans than this say nothing about an average. */
const AVERAGE_MIN_LIVES = 3;

/** Names listed with their count, most frequent first. */
const TOP_NAMES = 10;

/** Years a figure belongs to, to be marked on a band through time. */
export type FigureSpan = readonly [from: number, to: number];

/** A name and everyone whose first name carries it. */
export interface NameBearers {
  name: string;
  personIds: string[];
}

/** A person and a number of years, and when they lived. */
export interface PersonYears {
  personId: string;
  years: number;
  span: FigureSpan;
  /**
   * For a living person whose sources end before this year: the year they
   * were last recorded ("as of 2012"), since when nothing is known.
   */
  recordedYear?: number;
}

/** A few numbers that describe a tree, for its overview and its figures. */
export interface TreeFigures {
  /** The longest line of descent in the whole tree, in generations. */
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
    /** The known ancestors of that generation. */
    personIds: string[];
  } | null;
  /** The home person's ancestors who stand in their tree more than once. */
  implex: { times: number; personIds: string[] } | null;
  longestLife: PersonYears | null;
  averageLife: { years: number; lives: number } | null;
  earliest: { personId: string; year: number } | null;
  largestFamily: {
    familyId: string;
    children: number;
    partnerIds: string[];
    childIds: string[];
    span: FigureSpan | null;
  } | null;
  /** The oldest and the youngest of them whose birth year is known. */
  oldestLiving: PersonYears | null;
  youngestLiving: PersonYears | null;
  /** Children per family, over the families that have any. */
  averageChildren: { children: number; families: number } | null;
  surnames: { count: number; top: NameBearers[] };
  /** First given names, most frequent first. */
  givenNames: NameBearers[];
}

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
      // One who stands twice in the generation is one person, born once.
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

const homeFigures = (
  snapshot: TreeSnapshot,
  homeId: string | null
): Pick<TreeFigures, "ancestors" | "implex"> => {
  if (!(homeId && snapshot.persons.has(homeId))) {
    return { ancestors: null, implex: null };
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
    const birth = birthOf(snapshot, personId);
    const born = yearOfEvent(birth);
    if (born === null) {
      continue;
    }
    const death = deathOf(snapshot, personId);
    const died = yearOfEvent(death);
    const years = ageOn(birth, death);
    if (years !== null && died !== null && died >= born) {
      total += years;
      lives += 1;
      if (!longestLife || years > longestLife.years) {
        longestLife = { personId, span: [born, died], years };
      }
    }
    if (!earliest || born < earliest.year) {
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

const spanOf = (years: readonly (number | null)[]): FigureSpan | null => {
  const known = years.filter((year) => year !== null);
  return known.length > 0 ? [Math.min(...known), Math.max(...known)] : null;
};

/**
 * The longest line of descent: every person's generation counted from
 * their earliest known ancestor, the deepest one wins.
 */
const generationsOf = (snapshot: TreeSnapshot): number => {
  const depth = new Map<string, number>();
  const measure = (personId: string, path: Set<string>): number => {
    const known = depth.get(personId);
    if (known !== undefined) {
      return known;
    }
    if (path.has(personId)) {
      return 0;
    }
    path.add(personId);
    let deepest = 0;
    for (const { parentId } of parentsOf(snapshot, personId)) {
      deepest = Math.max(deepest, measure(parentId, path));
    }
    path.delete(personId);
    depth.set(personId, deepest + 1);
    return deepest + 1;
  };
  let generations = 0;
  for (const personId of snapshot.persons.keys()) {
    generations = Math.max(generations, measure(personId, new Set()));
  }
  return generations;
};

const livingFigures = (
  snapshot: TreeSnapshot,
  today: number
): Pick<TreeFigures, "oldestLiving" | "youngestLiving"> => {
  const year = yearOfJdn(today);
  const todayDate: HistoricalDate = {
    date: fromJdn(today),
    kind: "point",
    qualifier: "EXACT",
  };
  let oldestLiving: PersonYears | null = null;
  let youngestLiving: PersonYears | null = null;
  for (const personId of snapshot.persons.keys()) {
    if (!isAlive(snapshot, personId, today)) {
      continue;
    }
    const birth = birthOf(snapshot, personId);
    const born = yearOfEvent(birth);
    const years = ageOn(birth, todayDate);
    if (born === null || years === null || born > year) {
      continue;
    }
    const entry: PersonYears = { personId, span: [born, year], years };
    if (!oldestLiving || entry.years > oldestLiving.years) {
      oldestLiving = entry;
    }
    if (!youngestLiving || entry.years < youngestLiving.years) {
      youngestLiving = entry;
    }
  }
  // Only the two named ones say how old their sources are.
  for (const entry of [oldestLiving, youngestLiving]) {
    const recorded = entry
      ? outdatedRecordYearOf(snapshot, entry.personId, today)
      : null;
    if (entry && recorded !== null) {
      entry.recordedYear = recorded;
    }
  }
  return { oldestLiving, youngestLiving };
};

/** Persons grouped by a name, the most frequent first. */
const byName = (
  personIds: readonly string[],
  nameOf: (personId: string) => string,
  collator: Intl.Collator
): NameBearers[] =>
  [...groupBy(personIds, (personId) => nameOf(personId) || null)]
    .map(([name, bearers]) => ({ name, personIds: bearers }))
    .toSorted(
      (left, right) =>
        right.personIds.length - left.personIds.length ||
        collator.compare(left.name, right.name)
    );

const nameFigures = (
  snapshot: TreeSnapshot,
  locale: string
): Pick<TreeFigures, "givenNames" | "surnames"> => {
  const ids = [...snapshot.persons.keys()];
  const collator = collatorFor(locale);
  const surnames = byName(
    ids,
    (personId) => primaryName(snapshot, personId)?.surname?.trim() ?? "",
    collator
  );
  const givenNames = byName(
    ids,
    (personId) => firstGivenName(snapshot, personId),
    collator
  );
  return {
    givenNames: givenNames.slice(0, TOP_NAMES),
    surnames: { count: surnames.length, top: surnames.slice(0, TOP_NAMES) },
  };
};

const averageChildrenOf = (
  snapshot: TreeSnapshot
): TreeFigures["averageChildren"] => {
  let children = 0;
  let families = 0;
  for (const links of snapshot.childrenByFamily.values()) {
    const kids = links.filter((link) => isChildOfUnion(snapshot, link));
    if (kids.length > 0) {
      children += kids.length;
      families += 1;
    }
  }
  return families >= AVERAGE_MIN_LIVES
    ? { children: Math.round((children / families) * 10) / 10, families }
    : null;
};

const largestFamilyOf = (
  snapshot: TreeSnapshot
): TreeFigures["largestFamily"] => {
  let largest: TreeFigures["largestFamily"] = null;
  for (const [familyId, links] of snapshot.childrenByFamily) {
    const children = links.filter((link) => isChildOfUnion(snapshot, link));
    if (
      children.length >= LARGE_FAMILY &&
      (!largest || children.length > largest.children)
    ) {
      largest = {
        childIds: children.map((child) => child.childId),
        children: children.length,
        familyId,
        partnerIds: (snapshot.partnersByFamily.get(familyId) ?? []).map(
          (partner) => partner.personId
        ),
        span: spanOf(
          children.map((child) => yearOfEvent(birthOf(snapshot, child.childId)))
        ),
      };
    }
  }
  return largest;
};

/**
 * Numbers worth a glance: how many generations the tree spans, the
 * longest and the average life, the earliest trace, the largest family,
 * the oldest and youngest of the living, names, and from the home person
 * (when there is one) how complete the ancestry is and who stands in it
 * twice. A figure the tree cannot tell is `null`.
 */
export const treeFigures = (
  snapshot: TreeSnapshot,
  homeId: string | null,
  locale = "de",
  today: number = todayAsJdn()
): TreeFigures => ({
  ...homeFigures(snapshot, homeId),
  ...lifeFigures(snapshot),
  ...livingFigures(snapshot, today),
  ...nameFigures(snapshot, locale),
  averageChildren: averageChildrenOf(snapshot),
  generations: generationsOf(snapshot),
  largestFamily: largestFamilyOf(snapshot),
});
