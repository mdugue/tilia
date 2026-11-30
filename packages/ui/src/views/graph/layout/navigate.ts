import type { LayoutNode } from "./types";

export type Direction = "up" | "down" | "left" | "right";

const centre = (node: LayoutNode) => ({
  x: node.x + node.width / 2,
  y: node.y + node.height / 2,
});

/** Sideways distance counts double, so "up" prefers what is really above. */
const CROSS_WEIGHT = 2;

const score = (
  from: LayoutNode,
  to: LayoutNode,
  direction: Direction
): number => {
  const a = centre(from);
  const b = centre(to);
  const dx = b.x - a.x;
  const dy = b.y - a.y;
  const horizontal = direction === "left" || direction === "right";
  const along = horizontal ? dx : dy;
  const forward = direction === "left" || direction === "up" ? -along : along;
  if (forward <= 0) {
    return Number.POSITIVE_INFINITY;
  }
  const across = Math.abs(horizontal ? dy : dx);
  return forward + across * CROSS_WEIGHT;
};

/** The nearest node in a direction, for arrow-key navigation. */
export const neighbourInDirection = (
  nodes: readonly LayoutNode[],
  fromId: string,
  direction: Direction
): string | null => {
  const from = nodes.find((node) => node.id === fromId);
  if (!from) {
    return null;
  }
  let best: string | null = null;
  let bestScore = Number.POSITIVE_INFINITY;
  for (const node of nodes) {
    const value = node.id === fromId ? bestScore : score(from, node, direction);
    if (value < bestScore) {
      best = node.id;
      bestScore = value;
    }
  }
  return best;
};
