import { useReactFlow } from "@xyflow/react";
import { useLayoutEffect, useRef } from "react";
import type { RefObject } from "react";

import type { Point } from "../layout/types";
import { useGraphView } from "./state";
import type { LaidOutGraph } from "./use-graph-layout";

/**
 * `includeHiddenNodes`: without it React Flow fits only measured nodes,
 * i.e. the ones `onlyRenderVisibleElements` has rendered so far.
 */
export const FIT_OPTIONS = {
  includeHiddenNodes: true,
  maxZoom: 1,
  padding: 0.12,
} as const;

const MOVE_MS = 240;

/** 0 when the user asked for reduced motion. */
export const motionDuration = (): number =>
  globalThis.matchMedia?.("(prefers-reduced-motion: reduce)").matches
    ? 0
    : MOVE_MS;

const linear = (progress: number): number => progress;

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
  rootRef: RefObject<HTMLDivElement | null>
): void => {
  const flow = useReactFlow();
  const shownRef = useRef<Shown | null>(null);

  useLayoutEffect(() => {
    const before = shownRef.current;
    const after = describe(graph);
    shownRef.current = after;
    if (!before) {
      return;
    }
    const duration = motionDuration();
    // Edge routes cannot glide with the nodes: hide them while nodes move.
    const root = rootRef.current;
    if (root && duration > 0) {
      root.dataset.settling = "";
      setTimeout(() => {
        delete root.dataset.settling;
      }, duration);
    }
    if (before.focusNodeId !== after.focusNodeId) {
      requestAnimationFrame(() => {
        void flow.fitView({ ...FIT_OPTIONS, duration });
      });
      return;
    }
    const shift = anchorShift(before, after);
    if (shift) {
      const { x, y, zoom } = flow.getViewport();
      void flow.setViewport(
        { x: x - shift.x * zoom, y: y - shift.y * zoom, zoom },
        { duration, ease: linear, interpolate: "linear" }
      );
    }
  }, [graph, flow, rootRef]);
};
