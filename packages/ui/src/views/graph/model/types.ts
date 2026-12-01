import type { FamilyType, ParentRelation, Sex } from "@tilia/core";

import type { LinkRequest } from "../../../components/editors/family-plan";
import type { NewPersonLink } from "../../../state/ui";

export type BranchDirection = "up" | "down";

/** View-state key for one person's expanded / collapsed branch. */
export type BranchKey = `${BranchDirection}:${string}`;

export const branchKey = (
  direction: BranchDirection,
  personId: string
): BranchKey => `${direction}:${personId}`;

export const personNodeId = (personId: string): string => `p:${personId}`;
export const unionNodeId = (familyId: string): string => `u:${familyId}`;
/** A place nobody stands in yet, e.g. `s:parent:<personId>`. */
export const slotNodeId = (role: SlotRole, ownerId: string): string =>
  `s:${role}:${ownerId}`;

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
  /**
   * The tree is being edited: it also shows the focus person's brothers
   * and sisters, and the empty places where somebody can be added.
   */
  editing?: boolean;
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
  /** Not recorded: the union a new partner of the focus person would found. */
  pending?: boolean;
}

/** What a new person in an empty place would be to the tree. */
export type SlotRole = "parent" | "partner" | "child" | "sibling";

/**
 * An empty place of the tree while it is edited: a parent, partner, child
 * or sibling nobody has entered yet, where they would stand.
 */
export interface GraphSlot {
  /** Stable node id, `s:<role>:<person or family id>`. */
  id: string;
  role: SlotRole;
  rank: number;
  /** The person (raw id) the relative is added to, to name the place. */
  ofPersonId: string | null;
  /**
   * The person node it stands next to in its row; `null` puts it first.
   * ELK keeps the model order, so this decides where the place opens.
   */
  beside: { id: string; side: "before" | "after" } | null;
  /** How a new person is linked in. */
  created: NewPersonLink;
  /** How an existing person is linked in. */
  existing: LinkRequest;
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

/** The line of an empty place: where a new relative would be connected. */
export interface SlotEdge {
  id: string;
  kind: "slot";
  /** The upper node. */
  source: string;
  /** The lower node. */
  target: string;
}

export type GraphEdge = PartnerEdge | ChildEdge | SlotEdge;

export interface GraphModel {
  persons: GraphPerson[];
  unions: GraphUnion[];
  edges: GraphEdge[];
  /** Empty places; only while the tree is edited. */
  slots?: GraphSlot[];
}

export const EMPTY_MODEL: GraphModel = { edges: [], persons: [], unions: [] };
