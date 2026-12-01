export interface Size {
  width: number;
  height: number;
}

export interface Point {
  x: number;
  y: number;
}

export interface LayoutSizes {
  person: Size;
  union: Size;
  slot: Size;
  /** The union a further partner would found: only where two lines meet. */
  joint: Size;
}

/**
 * A person's card holds a name of two lines over the dates. Union nodes
 * are 44px so they stay a comfortable touch target. An empty place is as
 * wide as a person, so the columns stay, and as low as its one line.
 */
export const DEFAULT_SIZES: LayoutSizes = {
  joint: { height: 12, width: 12 },
  person: { height: 64, width: 188 },
  slot: { height: 44, width: 188 },
  union: { height: 44, width: 44 },
};

export interface LayoutNode extends Point, Size {
  id: string;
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
