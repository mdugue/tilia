import { PERSON_BOX } from "../../family/person-size";

export interface Size {
  width: number;
  height: number;
}

export interface Point {
  x: number;
  y: number;
}

/**
 * A person's card holds a name of two lines over the dates. A union is the
 * seam between two partners who stand under each other (`stack.ts`): its
 * rings and the year in one line. An empty place is as wide as a person, so
 * the columns stay, and as low as its one line. A joint is the union a
 * further partner would found: only where two lines meet.
 */
export const SIZES = {
  joint: { height: 12, width: 12 },
  person: PERSON_BOX,
  slot: { height: 44, width: 188 },
  union: { height: 22, width: 68 },
} satisfies Record<string, Size>;

export interface LayoutNode extends Point, Size {
  id: string;
  /** In a block of partners: whether somebody stands over or under them. */
  among?: { over: boolean; under: boolean };
  /** A union above a partner: so far below it its children's line begins. */
  drop?: number;
  /** A union above another one of the same block. */
  isPassed?: boolean;
}

export interface LayoutEdge {
  id: string;
  /** Start point, bend points, end point in graph coordinates. */
  points: Point[];
}

/** Renderer-independent result: positions and edge routes. */
export interface GraphLayout extends Size {
  nodes: LayoutNode[];
  edges: LayoutEdge[];
}
