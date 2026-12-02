import type { GraphModel } from "./types";

/** The empty trail. */
export const NO_EDGES: ReadonlySet<string> = new Set();

interface Step {
  /** The node this one was reached from. */
  from: string;
  /** The connection that led here. */
  edgeId: string;
}

/**
 * The connections on the shortest way between two nodes of the tree, as
 * edge ids: how a person hangs together with the one the tree is built
 * around. Empty when they are the same node or nothing connects them.
 */
export const trailBetween = (
  model: GraphModel,
  fromId: string,
  toId: string
): ReadonlySet<string> => {
  if (fromId === toId) {
    return NO_EDGES;
  }
  const neighbours = new Map<string, { nodeId: string; edgeId: string }[]>();
  const link = (a: string, b: string, edgeId: string): void => {
    const known = neighbours.get(a);
    if (known) {
      known.push({ edgeId, nodeId: b });
    } else {
      neighbours.set(a, [{ edgeId, nodeId: b }]);
    }
  };
  for (const edge of model.edges) {
    link(edge.source, edge.target, edge.id);
    link(edge.target, edge.source, edge.id);
  }
  const reached = new Map<string, Step | null>([[fromId, null]]);
  // The queue grows while it is walked; the iterator picks that up.
  const queue = [fromId];
  for (const nodeId of queue) {
    if (nodeId === toId) {
      break;
    }
    for (const next of neighbours.get(nodeId) ?? []) {
      if (!reached.has(next.nodeId)) {
        reached.set(next.nodeId, { edgeId: next.edgeId, from: nodeId });
        queue.push(next.nodeId);
      }
    }
  }
  const trail = new Set<string>();
  let step = reached.get(toId) ?? null;
  while (step) {
    trail.add(step.edgeId);
    step = reached.get(step.from) ?? null;
  }
  return trail;
};
