import { memo } from "react";

import { CanvasMinimap } from "../../../components/canvas/canvas-parts";
import { useTranslation } from "../../../i18n";
import type { GraphNode } from "../layout/scene";
import type { GraphLayout } from "../layout/types";

const MAX_WIDTH = 200;
const MAX_HEIGHT = 150;
const RADIUS = 6;

const FILL = {
  F: "fill-sex-f",
  M: "fill-sex-m",
  U: "fill-sex-u",
  X: "fill-sex-x",
} as const;

const MinimapView = ({
  layout,
  nodes,
}: {
  layout: GraphLayout;
  nodes: GraphNode[];
}) => {
  const { t } = useTranslation("graph");
  if (layout.width <= 0 || layout.height <= 0) {
    return null;
  }
  const scale = Math.min(MAX_WIDTH / layout.width, MAX_HEIGHT / layout.height);
  return (
    <CanvasMinimap
      height={layout.height * scale}
      label={t("canvas.minimap")}
      width={layout.width * scale}
    >
      <svg
        aria-hidden="true"
        className="block size-full"
        preserveAspectRatio="none"
        viewBox={`0 0 ${layout.width} ${layout.height}`}
      >
        {nodes.map((node) => (
          <rect
            className={
              node.kind === "person"
                ? FILL[node.person.sex]
                : "fill-muted-foreground"
            }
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
