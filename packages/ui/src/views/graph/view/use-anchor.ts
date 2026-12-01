import { useLayoutEffect, useRef } from "react";

import type { CanvasController } from "../../../components/canvas/canvas";
import { useGraphView } from "./state";
import type { LaidOutGraph } from "./use-graph-layout";

const focusNodeId = ({ model }: LaidOutGraph): string | undefined =>
  model.persons.find((person) => person.isFocus)?.id;

/**
 * Keeps the view meaningful from one layout to the next: a new focus person
 * is fitted; otherwise the node the user acted on (or the focus person)
 * stays where it is while the rest of the graph moves.
 */
export const useAnchor = (
  graph: LaidOutGraph,
  controller: CanvasController
): void => {
  const shown = useRef<LaidOutGraph | null>(null);

  useLayoutEffect(() => {
    const before = shown.current;
    shown.current = graph;
    if (!before) {
      return;
    }
    const focusId = focusNodeId(graph);
    if (focusNodeId(before) !== focusId) {
      controller.fit();
      return;
    }
    const anchorId = useGraphView.getState().anchorNodeId ?? focusId;
    const from = before.layout.nodes.find((node) => node.id === anchorId);
    const to = graph.layout.nodes.find((node) => node.id === anchorId);
    if (from && to && (from.x !== to.x || from.y !== to.y)) {
      controller.shift(to.x - from.x, to.y - from.y);
    }
  }, [graph, controller]);
};
