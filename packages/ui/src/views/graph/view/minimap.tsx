import { memo } from "react";

import { CanvasMinimap } from "../../../components/canvas/canvas-parts";
import type { GraphNode } from "../layout/scene";
import type { GraphLayout } from "../layout/types";

const MAX_WIDTH = 200;
const MAX_HEIGHT = 150;
const RADIUS = 6;

/** The focus person stands out; an empty place is only hinted at. */
const toneOf = (node: GraphNode): string => {
  if (node.kind === "person" && node.person.isFocus) {
    return "fill-accent";
  }
  const empty =
    node.kind === "slot" || (node.kind === "union" && node.union.pending);
  return empty ? "fill-muted-foreground/25" : "fill-muted-foreground/60";
};

const MinimapView = ({
  layout,
  nodes,
}: {
  layout: GraphLayout;
  nodes: GraphNode[];
}) => {
  if (layout.width <= 0 || layout.height <= 0) {
    return null;
  }
  const scale = Math.min(MAX_WIDTH / layout.width, MAX_HEIGHT / layout.height);
  return (
    <CanvasMinimap height={layout.height * scale} width={layout.width * scale}>
      <svg
        aria-hidden="true"
        className="block size-full"
        preserveAspectRatio="none"
        viewBox={`0 0 ${layout.width} ${layout.height}`}
      >
        {nodes.map((node) => (
          <rect
            className={toneOf(node)}
            height={node.box.height}
            key={node.id}
            rx={RADIUS}
            width={node.box.width}
            x={node.box.x}
            y={node.box.y}
          />
        ))}
      </svg>
    </CanvasMinimap>
  );
};

export const Minimap = memo(MinimapView);
