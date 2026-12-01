import type { Locale } from "../locale";
import type { FamilyType, ParentRelation } from "../schema";

export type KinLocale = Locale;

/**
 * - `self`: both ids are the same person.
 * - `blood`: connected through parent/child links only (lineage). Adoptive,
 *   foster and guardian links count as lineage too and set `nonBiological`.
 * - `partner`: both are partners of one family.
 * - `in-law`: lineage plus a partner link at one (or both) ends.
 * - `step`: step relationship, either recorded (a `step` parent link on the
 *   path) or structural (parent's partner, partner's child, step-sibling).
 *
 * "Not related" is represented by `null`, not by a kind.
 */
export type KinshipKind = "self" | "blood" | "partner" | "in-law" | "step";

/** One move along the path from A to B. */
export interface KinshipStep {
  /** The person this step arrives at. */
  personId: string;
  direction: "up" | "down" | "partner";
  /** Relation of the parent link used; `null` for partner steps. */
  relation: ParentRelation | null;
  /** Family the link belongs to. */
  familyId: string;
}

export interface Kinship {
  kind: KinshipKind;
  /**
   * Generations from A up to the common ancestor. For `in-law` / `step`
   * relationships `up` / `down` describe the lineage part of the path (from
   * A, or from A's partner when `viaPartnerOfA`, to B, or to B's partner
   * when `viaPartnerOfB`).
   */
  up: number;
  /** Generations from the common ancestor down to B. */
  down: number;
  /**
   * Only ONE shared ancestor at the top instead of a couple (half-siblings,
   * half-cousins). Always `false` for direct lines.
   */
  half: boolean;
  /** The apex of the lineage part; empty for partners and step-siblings. */
  commonAncestorIds: string[];
  /**
   * Ordered chain from A to B. A itself is EXCLUDED; the last step's
   * `personId` is B. Empty for `self`.
   */
  path: KinshipStep[];
  /** Any adopted / foster / step / guardian link on the path. */
  nonBiological: boolean;
  /** The path starts with a partner step (B is a relative of A's partner). */
  viaPartnerOfA: boolean;
  /** The path ends with a partner step (B is a relative's partner). */
  viaPartnerOfB: boolean;
  /** Type of the shared family for `partner`, otherwise `null`. */
  partnerFamilyType: FamilyType | null;
}

export interface KinshipOptions {
  /** Upper bound for the upward search on each side (default 40). */
  maxGenerations?: number;
}

export interface LineageOptions {
  maxGenerations?: number;
  /** Follow only `biological` / `unknown` parent links. */
  biologicalOnly?: boolean;
}

export interface ImplexGeneration {
  generation: number;
  /** 2^generation ancestor slots. */
  possible: number;
  /** Filled slots. */
  known: number;
  /** Different persons among the filled slots. */
  distinct: number;
}
