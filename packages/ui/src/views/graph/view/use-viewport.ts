import { useLayoutEffect, useRef } from "react";
import type { RefObject } from "react";

import { GLIDE_MS } from "../../../components/canvas/canvas";
import type { CanvasController } from "../../../components/canvas/canvas";
import type { Point } from "../layout/types";
import { useGraphView } from "./state";
import type { LaidOutGraph } from "./use-graph-layout";

interface Shown {
  focusNodeId: string | null;
  positions: Map<string, Point>;
}

const describe = (graph: LaidOutGraph): Shown => ({
  focusNodeId: graph.model.persons.find((person) => person.isFocus)?.id ?? null,
  positions: new Map(
    graph.layout.nodes.map((node) => [node.id, { x: node.x, y: node.y }])
  ),
});

/** How far the anchor node moved between two layouts. */
const anchorShift = (before: Shown, after: Shown): Point | null => {
  const anchorId = useGraphView.getState().anchorNodeId ?? after.focusNodeId;
  const from = anchorId ? before.positions.get(anchorId) : undefined;
  const to = anchorId ? after.positions.get(anchorId) : undefined;
  if (!from || !to || (from.x === to.x && from.y === to.y)) {
    return null;
  }
  return { x: to.x - from.x, y: to.y - from.y };
};

/**
 * Keeps the viewport meaningful across layouts: a new focus person is
 * fitted with an animation; otherwise the node the user acted on (or the
 * focus person) stays where it is while the rest of the graph moves.
 */
export const useViewportSync = (
  graph: LaidOutGraph,
  controller: CanvasController,
  edgesRef: RefObject<SVGSVGElement | null>
): void => {
  const shownRef = useRef<Shown | null>(null);

  useLayoutEffect(() => {
    const before = shownRef.current;
    const after = describe(graph);
    shownRef.current = after;
    if (!before) {
      return;
    }
    const edges = edgesRef.current;
    if (edges) {
      edges.dataset.settling = "";
      setTimeout(() => {
        delete edges.dataset.settling;
      }, GLIDE_MS);
    }
    if (before.focusNodeId !== after.focusNodeId) {
      controller.fit({ animate: true });
      return;
    }
    const shift = anchorShift(before, after);
    if (shift) {
      controller.shift(shift.x, shift.y, { animate: true });
    }
  }, [graph, controller, edgesRef]);
};
