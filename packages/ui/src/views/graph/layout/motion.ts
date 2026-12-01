import type { GraphNode, RoutedEdge } from "./scene";
import type { Point } from "./types";

/** What is on the canvas for one layout. */
export interface Scene {
  nodes: readonly GraphNode[];
  edges: readonly RoutedEdge[];
}

export interface Move<Value> {
  from: Value;
  to: Value;
}

/**
 * How the canvas gets from one layout to the next: what glides, what only
 * appears once the rest has arrived.
 */
export interface Motion {
  /** Nodes that change place, by id; positions are their top left corners. */
  nodes: Map<string, Move<Point>>;
  /** Edges whose route changes, by id, with as many points before as after. */
  edges: Map<string, Move<Point[]>>;
  /** Ids of nodes and edges that are new, or whose route cannot glide. */
  entering: Set<string>;
}

const STRAIGHT = 2;
const ONE_STEP = 4;

/** A straight route as a stepped one whose step has no width. */
const withStep = (
  [start, end]: readonly Point[],
  like: readonly Point[]
): Point[] | null => {
  const [first, bend, , last] = like;
  if (!(start && end && first && bend && last)) {
    return null;
  }
  const span = last.y - first.y;
  const share = span === 0 ? 1 / 2 : (bend.y - first.y) / span;
  const y = start.y + (end.y - start.y) * share;
  return [start, { x: start.x, y }, { x: end.x, y }, end];
};

/**
 * Two routes of one edge with the same number of points, so each point can
 * glide to its counterpart; `null` when their shapes differ too much.
 */
export const alignRoutes = (
  from: readonly Point[],
  to: readonly Point[]
): Move<Point[]> | null => {
  if (from.length === to.length) {
    return { from: [...from], to: [...to] };
  }
  if (from.length === STRAIGHT && to.length === ONE_STEP) {
    const stepped = withStep(from, to);
    return stepped && { from: stepped, to: [...to] };
  }
  if (from.length === ONE_STEP && to.length === STRAIGHT) {
    const stepped = withStep(to, from);
    return stepped && { from: [...from], to: stepped };
  }
  return null;
};

const samePoint = (a: Point, b: Point): boolean => a.x === b.x && a.y === b.y;

const sameRoute = (a: readonly Point[], b: readonly Point[]): boolean =>
  a.length === b.length &&
  a.every((point, index) => {
    const other = b[index];
    return other !== undefined && samePoint(point, other);
  });

/** Where things are while a motion is under way, to start the next one from. */
export interface Underway {
  nodes: ReadonlyMap<string, Point>;
  edges: ReadonlyMap<string, readonly Point[]>;
}

const NOTHING_UNDERWAY: Underway = { edges: new Map(), nodes: new Map() };

/**
 * Plans the way from `before` to `after`. `offset` is how far the view was
 * moved (in canvas units) to keep an anchor in place: everything old is
 * seen that much further along. `underway` overrides where things start,
 * when the last motion had not finished.
 */
export const planMotion = (
  before: Scene,
  after: Scene,
  offset: Point,
  underway: Underway = NOTHING_UNDERWAY
): Motion => {
  const shift = (point: Point): Point => ({
    x: point.x + offset.x,
    y: point.y + offset.y,
  });
  const oldNodes = new Map(before.nodes.map((node) => [node.id, node.box]));
  const oldEdges = new Map(before.edges.map((edge) => [edge.id, edge.points]));
  const motion: Motion = {
    edges: new Map(),
    entering: new Set(),
    nodes: new Map(),
  };

  for (const node of after.nodes) {
    const old = underway.nodes.get(node.id) ?? oldNodes.get(node.id);
    if (old) {
      const from = shift(old);
      if (!samePoint(from, node.box)) {
        motion.nodes.set(node.id, {
          from,
          to: { x: node.box.x, y: node.box.y },
        });
      }
    } else {
      motion.entering.add(node.id);
    }
  }

  for (const edge of after.edges) {
    const old = underway.edges.get(edge.id) ?? oldEdges.get(edge.id);
    const aligned = old && alignRoutes(old.map(shift), edge.points);
    if (!aligned) {
      motion.entering.add(edge.id);
    } else if (!sameRoute(aligned.from, aligned.to)) {
      motion.edges.set(edge.id, aligned);
    }
  }
  return motion;
};

export const mix = (from: number, to: number, progress: number): number =>
  from + (to - from) * progress;

export const mixPoint = (
  { from, to }: Move<Point>,
  progress: number
): Point => ({
  x: mix(from.x, to.x, progress),
  y: mix(from.y, to.y, progress),
});

export const mixRoute = (
  { from, to }: Move<Point[]>,
  progress: number
): Point[] =>
  to.map((point, index) =>
    mixPoint({ from: from[index] ?? point, to: point }, progress)
  );

/** Whether anything would be seen to happen. */
export const isStill = (motion: Motion): boolean =>
  motion.nodes.size === 0 &&
  motion.edges.size === 0 &&
  motion.entering.size === 0;

interface Identified {
  id: string;
}

/** The ids in `before` that `after` no longer has. */
export const leavingIds = (
  before: Iterable<Identified>,
  after: Iterable<Identified>
): Set<string> => {
  const kept = new Set<string>();
  for (const { id } of after) {
    kept.add(id);
  }
  const leaving = new Set<string>();
  for (const { id } of before) {
    if (!kept.has(id)) {
      leaving.add(id);
    }
  }
  return leaving;
};
