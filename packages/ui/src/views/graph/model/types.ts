import type { FamilyType, Locale, ParentRelation, Sex } from "@urahn/core";

import type { RelativeSlot } from "../../../components/editors/family-plan";

export type BranchDirection = "up" | "down";

/** Key of one person's branch that is opened beyond the generation limits. */
export const branchKey = (
  direction: BranchDirection,
  personId: string
): string => `${direction}:${personId}`;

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
  /** Also show the other children of every shown parent union. */
  includeSiblings?: boolean;
  /** Also show every union and partner of every shown person. */
  includePartners?: boolean;
  /**
   * The tree is being edited: it also shows the focus person's brothers
   * and sisters, and the empty places where somebody can be added.
   */
  editing?: boolean;
  /** The language of the lifespans' centuries ("19. Jh."); German without. */
  locale?: Locale;
}

/** Whether this person's branch was opened by hand. */
export const openedByHand = (
  options: GraphModelOptions,
  direction: BranchDirection,
  personId: string
): boolean => options.expanded?.has(branchKey(direction, personId)) ?? false;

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
  /** Not `hiddenParents > 0`: a hidden family may name no parent yet. */
  hasHiddenParents: boolean;
  /** How many parents / children showing the branch would bring in. */
  hiddenParents: number;
  hiddenChildren: number;
  /** Partners of unions not shown, which open with the children. */
  hiddenPartners: number;
  /**
   * The parents' / children's branch was opened by hand. Part of the model,
   * so a handle shows what the drawn tree was built with, not what the
   * address asks for next.
   */
  parentsOpened: boolean;
  childrenOpened: boolean;
}

export interface GraphUnion {
  /** Stable node id, `u:<familyId>`. */
  id: string;
  familyId: string;
  /** Rank of the lowest partner; children sit at least one rank below. */
  rank: number;
  type: FamilyType;
  marriageYear: number | null;
  /** Person node ids, the man first. */
  partnerIds: string[];
  /** Person node ids of the shown children, family order. */
  childIds: string[];
  /** Children not shown: the union's own handle opens them. */
  hiddenChildren: number;
  /** The children were opened at the union's handle. */
  childrenOpened: boolean;
  /** Not recorded: the union a new partner of the focus person would found. */
  pending?: boolean;
}

/** What a new person in an empty place would be to the tree. */
type SlotRole = "parent" | "partner" | "child" | "sibling";

/**
 * An empty place of the tree while it is edited: a parent, partner, child
 * or sibling nobody has entered yet, where they would stand.
 */
export interface GraphSlot extends RelativeSlot {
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
}

/**
 * A line from an upper node (`source`) to a lower one (`target`): a partner
 * to their union, or the dashed line of an empty place, where a new
 * relative would be connected.
 */
interface PlainEdge {
  id: string;
  kind: "partner" | "slot";
  source: string;
  target: string;
}

export interface ChildEdge extends Omit<PlainEdge, "kind"> {
  kind: "child";
  /** Relation that styles the edge; the non-biological one wins. */
  relation: ParentRelation;
  /**
   * Set when the partners' relations differ: the person (raw id) the
   * `relation` applies to. `null` = it applies to every partner.
   */
  appliesToPersonId: string | null;
}

export type GraphEdge = PlainEdge | ChildEdge;

export interface GraphModel {
  persons: GraphPerson[];
  unions: GraphUnion[];
  edges: GraphEdge[];
  /** Empty places; only while the tree is edited. */
  slots?: GraphSlot[];
}

/** For a look-up that found nothing. */
export const EMPTY: readonly never[] = [];

export const EMPTY_MODEL: GraphModel = { edges: [], persons: [], unions: [] };
