import { fromCanonical } from "../dates/canonical";
import { yearSpanOf } from "../dates/sort";
import { descendantsOf } from "../kinship/graph";
import { normalizeName } from "../phonetics";
import { todayAsJdn, yearOfJdn } from "../sanity/context";
import {
  birthOf,
  deathOf,
  partnersOf,
  primaryName,
} from "../snapshot/selectors";
import type { LifeEvent, TreeSnapshot } from "../snapshot/types";
import { isAlive, yearOfEvent } from "./life";

/** Groups drawn on their own; the rest are counted together. */
const MAX_GROUPS = 6;
/** A surname needs at least this many people to stand on its own. */
const MIN_SURNAME = 2;
/** How long a life without a known end is taken to last. */
const ASSUMED_LIFE = 70;
/** The band counts the living per decade. */
export const BAND_STEP = 10;

export type BandGroupKind = "line" | "surname" | "other";

export interface BandGroup {
  /** `line:<founder>`, `surname:<name>` or `other`. */
  key: string;
  kind: BandGroupKind;
  /** The name of the line or the surname; empty for the rest. */
  label: string;
  /** For a line: the person it begins with. */
  founderId: string | null;
  /**
   * Persons alive in each decade, from `from` on. Someone whose dates only
   * name a century counts in part, so a count need not be whole.
   */
  counts: number[];
  /** Persons in the group whose lifetime is known well enough to draw. */
  persons: number;
}

export interface FamilyBand {
  /** The first year of the first decade. */
  from: number;
  /** The first year of the last decade. */
  to: number;
  /** Lines first (oldest founder first), then surnames by size, then the rest. */
  groups: BandGroup[];
  /** Persons left out because no year of birth is known. */
  undated: number;
}

const surnameOf = (snapshot: TreeSnapshot, personId: string): string =>
  primaryName(snapshot, personId)?.surname?.trim() ?? "";

const sameName = (left: string, right: string): boolean =>
  normalizeName(left) === normalizeName(right);

interface Claim {
  founderId: string;
  named: boolean;
  distance: number;
  order: number;
}

const better = (next: Claim, held: Claim | undefined): boolean => {
  if (!held) {
    return true;
  }
  if (next.named !== held.named) {
    return next.named;
  }
  if (next.distance !== held.distance) {
    return next.distance < held.distance;
  }
  return next.order < held.order;
};

/**
 * The line each person belongs to. A line is its founder, their
 * descendants and whoever married into it. Someone who descends from two
 * founders counts once: in the line whose name they carry, else in the
 * nearer one, so the band never counts a person twice.
 */
const linesOf = (
  snapshot: TreeSnapshot,
  founders: readonly { id: string; name: string }[]
): Map<string, string> => {
  const claims = new Map<string, Claim>();
  for (const [order, founder] of founders.entries()) {
    const reach = new Map([
      [founder.id, [0]],
      ...descendantsOf(snapshot, founder.id),
    ]);
    for (const [personId, distances] of reach) {
      const claim: Claim = {
        distance: Math.min(...distances),
        founderId: founder.id,
        named: sameName(surnameOf(snapshot, personId), founder.name),
        order,
      };
      if (better(claim, claims.get(personId))) {
        claims.set(personId, claim);
      }
    }
  }
  const line = new Map<string, string>();
  for (const [personId, claim] of claims) {
    line.set(personId, claim.founderId);
  }
  // Partners join from the members by descent only, not from each other.
  const members = new Map(line);
  for (const [personId, founderId] of members) {
    for (const { partnerId } of partnersOf(snapshot, personId)) {
      if (partnerId && !line.has(partnerId)) {
        line.set(partnerId, founderId);
      }
    }
  }
  return line;
};

/** The first and the last year something may have happened in. */
interface Span {
  from: number;
  to: number;
}

interface Life {
  personId: string;
  born: Span;
  ended: Span;
}

const spanOfEvent = (event: LifeEvent | undefined): Span | null =>
  event?.dateValue && !event.isNegated
    ? yearSpanOf(fromCanonical(event.dateValue))
    : null;

const shifted = (span: Span, years: number): Span => ({
  from: span.from + years,
  to: span.to + years,
});

const point = (year: number): Span => ({ from: year, to: year });

const livesOf = (
  snapshot: TreeSnapshot,
  today: number
): { lives: Life[]; undated: number } => {
  const year = yearOfJdn(today);
  const lives: Life[] = [];
  let undated = 0;
  for (const personId of snapshot.persons.keys()) {
    const born = spanOfEvent(birthOf(snapshot, personId));
    if (born === null || born.from > year) {
      undated += 1;
      continue;
    }
    const died = spanOfEvent(deathOf(snapshot, personId));
    let ended = shifted(born, ASSUMED_LIFE);
    if (died !== null && died.to >= born.from) {
      ended = died;
    } else if (isAlive(snapshot, personId, today)) {
      ended = point(year);
    }
    lives.push({
      born,
      ended: { from: Math.min(ended.from, year), to: Math.min(ended.to, year) },
      personId,
    });
  }
  return { lives, undated };
};

/** The share of a span's years that lie in `[from, to]`, from 0 to 1. */
const shareWithin = (span: Span, from: number, to: number): number => {
  const overlap = Math.min(span.to, to) - Math.max(span.from, from) + 1;
  return Math.max(0, Math.min(1, overlap / (span.to - span.from + 1)));
};

/**
 * How much of a person counts in a decade: whether they were born by its
 * end and had not died before it began. A date that only names a century
 * ("between 1800 and 1899") counts in part, spread over its years, so a
 * tree of such dates does not pile up in one decade.
 */
const presence = (life: Life, decade: number): number =>
  shareWithin(life.born, Number.NEGATIVE_INFINITY, decade + BAND_STEP - 1) *
  shareWithin(life.ended, decade, Number.POSITIVE_INFINITY);

const decadeOf = (year: number): number =>
  Math.floor(year / BAND_STEP) * BAND_STEP;

/**
 * The family as a band through time: how many of its people were alive in
 * each decade, by line where the tree has lines, else by surname. Needs
 * no home person and grows only denser with a larger tree.
 */
export const familyBand = (
  snapshot: TreeSnapshot,
  today: number = todayAsJdn()
): FamilyBand | null => {
  const { lives, undated } = livesOf(snapshot, today);
  if (lives.length === 0) {
    return null;
  }
  const founders = [...snapshot.persons.values()]
    .filter((person) => person.lineage)
    .map((person) => ({
      born:
        yearOfEvent(birthOf(snapshot, person.id)) ?? Number.POSITIVE_INFINITY,
      id: person.id,
      name: person.lineage ?? "",
    }))
    .toSorted((left, right) => left.born - right.born);
  const line = linesOf(snapshot, founders);
  const groupOf = new Map<string, string>();
  const sizes = new Map<string, number>();
  for (const life of lives) {
    const founderId = line.get(life.personId);
    const surname = surnameOf(snapshot, life.personId);
    let key = "other";
    if (founderId) {
      key = `line:${founderId}`;
    } else if (surname) {
      key = `surname:${surname}`;
    }
    groupOf.set(life.personId, key);
    sizes.set(key, (sizes.get(key) ?? 0) + 1);
  }
  const lineKeys = founders
    .map((founder) => `line:${founder.id}`)
    .filter((key) => sizes.has(key))
    .toSorted((left, right) => (sizes.get(right) ?? 0) - (sizes.get(left) ?? 0))
    .slice(0, MAX_GROUPS);
  const surnameKeys = [...sizes]
    .filter(([key, size]) => key.startsWith("surname:") && size >= MIN_SURNAME)
    .toSorted((left, right) => right[1] - left[1])
    .slice(0, MAX_GROUPS - lineKeys.length)
    .map(([key]) => key);
  const shown = new Set([...lineKeys, ...surnameKeys]);
  const lineOrder = new Map(
    founders.map((founder, index) => [`line:${founder.id}`, index])
  );
  const keys = [
    ...lineKeys.toSorted(
      (left, right) => (lineOrder.get(left) ?? 0) - (lineOrder.get(right) ?? 0)
    ),
    ...surnameKeys,
  ];
  // A loop, not a spread: a tree may hold more persons than a call takes arguments.
  let first = Number.POSITIVE_INFINITY;
  for (const life of lives) {
    first = Math.min(first, life.born.from);
  }
  const from = decadeOf(first);
  const to = decadeOf(yearOfJdn(today));
  const length = (to - from) / BAND_STEP + 1;
  const counts = new Map<string, number[]>();
  const persons = new Map<string, number>();
  for (const life of lives) {
    const found = groupOf.get(life.personId) ?? "other";
    const key = shown.has(found) ? found : "other";
    const row = counts.get(key) ?? Array.from({ length }, () => 0);
    for (
      let decade = decadeOf(life.born.from);
      decade <= Math.min(life.ended.to, to);
      decade += BAND_STEP
    ) {
      const at = (decade - from) / BAND_STEP;
      row[at] = (row[at] ?? 0) + presence(life, decade);
    }
    counts.set(key, row);
    persons.set(key, (persons.get(key) ?? 0) + 1);
  }
  const founderName = new Map(
    founders.map((founder) => [founder.id, founder.name])
  );
  const groups: BandGroup[] = keys.map((key) => {
    const isLine = key.startsWith("line:");
    const id = key.slice(key.indexOf(":") + 1);
    return {
      counts: counts.get(key) ?? [],
      founderId: isLine ? id : null,
      key,
      kind: isLine ? "line" : "surname",
      label: isLine ? (founderName.get(id) ?? "") : id,
      persons: persons.get(key) ?? 0,
    };
  });
  const rest = counts.get("other");
  if (rest) {
    groups.push({
      counts: rest,
      founderId: null,
      key: "other",
      kind: "other",
      label: "",
      persons: persons.get("other") ?? 0,
    });
  }
  return { from, groups, to, undated };
};
