import { kinship as legalKinship } from "tree-utile/law/de";
import { consanguinity, nearest, relatedness } from "tree-utile/relate";
import type { Relationship } from "tree-utile/relate";
import { term } from "tree-utile/terms";
import { de } from "tree-utile/terms/de";
import { en } from "tree-utile/terms/en";
import { es } from "tree-utile/terms/es";
import { fr } from "tree-utile/terms/fr";
import { pt } from "tree-utile/terms/pt";
import { format, invert, parse, people } from "tree-utile/type";
import type { CanonicalPath, ParentLink } from "tree-utile/type";

import type { Sex } from "../schema";
import type { TreeSnapshot } from "../snapshot/types";
import { isPlaceholderId, kinGraphOf } from "./kin-data";
import type { KinLocale } from "./types";

/*
 * How two persons are related, found and named by the tree-utile library.
 * This module fixes the way Tilia asks: blood relationships before in-law
 * ones, every recorded parent link counts as descent, and long chains of
 * generations are counted ("3×-Urgroßvater") instead of repeated.
 */

/** One way two persons are related: the path between them and its measures. */
export type Relation = Relationship<string>;

/** A path from the first person to another one; names what that one is. */
export type RelationPath = CanonicalPath;

/**
 * - `blood`: parent and child links only.
 * - `step`: the same, with a recorded step link on the way.
 * - `partner`: the two are a couple.
 * - `in-law`: a blood relationship with a couple at one or both ends.
 * - `other`: anything further, e.g. the child of a parent's partner.
 */
export type RelationKind = "blood" | "step" | "partner" | "in-law" | "other";

/** Longest path, in parent, child and couple steps, the search follows. */
export const MAX_KINSHIP_STEPS = 30;

const EVERY_LINK = {
  descent: ["biological", "unknown", "adoptive", "foster", "guardian", "step"],
} as const;

const SEARCH = {
  maxSteps: MAX_KINSHIP_STEPS,
  order: "pathKind",
  view: EVERY_LINK,
} as const;

const STYLE = { generations: "count" } as const;

/** One terminology per language; a new language needs its own in tree-utile. */
const TERMINOLOGIES = { de, en, es, fr, pt } as const satisfies Record<
  KinLocale,
  unknown
>;

const COUPLE = { maxSteps: 1, order: "steps", view: EVERY_LINK } as const;

/**
 * The closest relationship first. A couple comes before everything else,
 * so spouses who are also cousins are "Ehefrau" first and "Cousine" second.
 */
const closestRelations = (
  snapshot: TreeSnapshot,
  fromId: string,
  toId: string
): readonly Relation[] => {
  if (!(snapshot.persons.has(fromId) && snapshot.persons.has(toId))) {
    return [];
  }
  const { index } = kinGraphOf(snapshot);
  const couple = nearest(index, fromId, toId, COUPLE).filter(
    (relation) => relation.metrics.unions === 1
  );
  return couple.length > 0 ? couple : nearest(index, fromId, toId, SEARCH);
};

/** The closest relationship, or `null` when nothing connects the two. */
export const findRelation = (
  snapshot: TreeSnapshot,
  fromId: string,
  toId: string
): Relation | null => closestRelations(snapshot, fromId, toId)[0] ?? null;

/**
 * Every relationship worth showing, closest first: the closest one where
 * it is not a blood relationship (a couple, an in-law), followed by all
 * distinct blood relationships. Empty when nothing connects the two.
 */
export const findRelations = (
  snapshot: TreeSnapshot,
  fromId: string,
  toId: string
): Relation[] => {
  const closest = closestRelations(snapshot, fromId, toId);
  const [first] = closest;
  if (!first) {
    return [];
  }
  const blood = consanguinity(kinGraphOf(snapshot).index, fromId, toId, {
    view: EVERY_LINK,
  });
  if (first.metrics.kind === "blood") {
    return blood.length > 0 ? [...blood] : [...closest];
  }
  return [...closest, ...blood];
};

/** What the person at the end of the path is to the one at its start. */
export const relationTerm = (path: RelationPath, locale: KinLocale): string =>
  term(path, TERMINOLOGIES[locale], STYLE).text;

/** The same relationship seen from the other person. */
export const reversePath = (relation: Relation): RelationPath =>
  invert(relation.path);

const PARENT_LETTERS: Record<Sex, string> = { F: "M", M: "F", U: "P", X: "P" };

/** "Urgroßvater" / "great-grandfather" for generation 3 and sex M. */
export const ancestorTerm = (
  generation: number,
  sex: Sex,
  locale: KinLocale
): string =>
  generation > 0
    ? relationTerm(
        parse(`${"P".repeat(generation - 1)}${PARENT_LETTERS[sex]}`),
        locale
      )
    : "";

type AnySegment = Relation["path"]["segments"][number];

const linksOf = (segment: AnySegment): ParentLink[] => {
  if (segment.kind === "ancestors" || segment.kind === "descendants") {
    return segment.chain.map((node) => node.link);
  }
  if (segment.kind === "collateral") {
    const [, ...below] = segment.down;
    return [
      ...segment.up.map((node) => node.link),
      ...segment.apex.parents.flatMap((parent) => [
        parent.ownLink,
        parent.otherLink,
      ]),
      ...below.map((node) => node.link),
    ];
  }
  return [];
};

const parentLinks = (relation: Relation): ParentLink[] =>
  relation.path.segments.flatMap((segment) => linksOf(segment));

export const relationKind = (relation: Relation): RelationKind => {
  const { kind } = relation.metrics;
  if (kind === "blood") {
    return parentLinks(relation).includes("step") ? "step" : "blood";
  }
  if (kind === "remote") {
    return "other";
  }
  return relation.metrics.births === 0 ? "partner" : "in-law";
};

/** Stable identity of a relationship within one pair of persons. */
export const relationKey = (relation: Relation): string =>
  [
    format(relation.path),
    ...people(relation.path).map((person) => person.id),
  ].join(":");

export interface RelationFacts {
  kind: RelationKind;
  /** Generations from the first person up to the top of the path. */
  up: number;
  /** Generations from there down to the other person. */
  down: number;
  /** Degree under German civil law; `null` where the law sees no kinship. */
  degree: number | null;
  /** The two lines meet in one shared parent, not in a couple. */
  half: boolean;
  /** An adoptive, foster, guardian or step link is on the way. */
  nonBiological: boolean;
  /** The parents in whom the two lines meet; empty for direct lines. */
  commonAncestorIds: string[];
}

const BIRTH_LINKS: ReadonlySet<ParentLink> = new Set(["biological", "unknown"]);

export const relationFacts = (relation: Relation): RelationFacts => {
  const apexes = relation.path.segments.flatMap((segment) =>
    segment.kind === "collateral" ? [segment.apex] : []
  );
  return {
    commonAncestorIds: apexes
      .flatMap((apex) => apex.parents.map((parent) => parent.person.id))
      .filter((personId) => !isPlaceholderId(personId)),
    degree: legalKinship(relation.path)?.degree ?? null,
    down: relation.metrics.down,
    half: apexes.some((apex) => apex.shared === "one"),
    kind: relationKind(relation),
    nonBiological: parentLinks(relation).some((link) => !BIRTH_LINKS.has(link)),
    up: relation.metrics.up,
  };
};

/**
 * Expected share of common descent (coefficient of relationship), from 0 to
 * 1, over every biological line between the two.
 */
export const sharedDescent = (
  snapshot: TreeSnapshot,
  fromId: string,
  toId: string
): number => relatedness(kinGraphOf(snapshot).index, fromId, toId);
