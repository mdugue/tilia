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
}

/** Union nodes are 44px so they stay a comfortable touch target. */
export const DEFAULT_SIZES: LayoutSizes = {
  person: { height: 60, width: 188 },
  union: { height: 44, width: 44 },
};

export interface LayoutNode extends Point, Size {
  id: string;
  kind: "person" | "union";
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

export const EMPTY_LAYOUT: GraphLayout = {
  edges: [],
  height: 0,
  nodes: [],
  width: 0,
};
