import type { FamilyType, ParentRelation, Sex } from "@tilia/core";

export type BranchDirection = "up" | "down";

/** View-state key for one person's expanded / collapsed branch. */
export type BranchKey = `${BranchDirection}:${string}`;

export const branchKey = (
  direction: BranchDirection,
  personId: string
): BranchKey => `${direction}:${personId}`;

export const personNodeId = (personId: string): string => `p:${personId}`;
export const unionNodeId = (familyId: string): string => `u:${familyId}`;

export interface GraphModelOptions {
  focusId: string;
  /** Ancestor generations above the focus person. */
  up: number;
  /** Descendant generations below the focus person. */
  down: number;
  /** Branches opened beyond the generation limits. */
  expanded?: ReadonlySet<string>;
  /** Branches closed although the limits would show them. */
  collapsed?: ReadonlySet<string>;
  /** Also show the other children of every shown parent union. */
  includeSiblings?: boolean;
  /** Also show every union and partner of every shown person. */
  includePartners?: boolean;
}

export interface GraphPerson {
  /** Stable node id, `p:<personId>`. */
  id: string;
  personId: string;
  /** Generation: focus = 0, parents −1, children +1. */
  rank: number;
  /** "" when no name is recorded. */
  name: string;
  /** "1743–1810", "* 1743", "† 1810" or "". */
  lifespan: string;
  sex: Sex;
  isFocus: boolean;
  hasHiddenParents: boolean;
  hasHiddenChildren: boolean;
  /** How many parents / children showing the branch would bring in. */
  hiddenParents: number;
  hiddenChildren: number;
  /** The parents are shown because of this person (can be collapsed). */
  parentsExpanded: boolean;
  /** The children are shown because of this person (can be collapsed). */
  childrenExpanded: boolean;
}

export interface GraphUnion {
  /** Stable node id, `u:<familyId>`. */
  id: string;
  familyId: string;
  /** Rank of the lowest partner; children sit at least one rank below. */
  rank: number;
  type: FamilyType;
  marriageYear: number | null;
  /** Person node ids, slot order. */
  partnerIds: string[];
  /** Person node ids of the shown children, family order. */
  childIds: string[];
}

export interface PartnerEdge {
  id: string;
  kind: "partner";
  /** Person node id. */
  source: string;
  /** Union node id. */
  target: string;
  slot: number;
}

export interface ChildEdge {
  id: string;
  kind: "child";
  /** Union node id. */
  source: string;
  /** Person node id. */
  target: string;
  /** Relation that styles the edge; the non-biological one wins. */
  relation: ParentRelation;
  biological: boolean;
  /**
   * Set when the partners' relations differ: the person (raw id) the
   * `relation` applies to. `null` = it applies to every partner.
   */
  appliesToPersonId: string | null;
}

export type GraphEdge = PartnerEdge | ChildEdge;

export interface GraphModel {
  persons: GraphPerson[];
  unions: GraphUnion[];
  edges: GraphEdge[];
}

export const EMPTY_MODEL: GraphModel = { edges: [], persons: [], unions: [] };
