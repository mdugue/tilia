import { useMemo, useRef } from "react";

import { createCanvasController } from "../../../components/canvas/canvas";
import { Canvas } from "../../../components/canvas/canvas-parts";
import { useTranslation } from "../../../i18n";
import { useIsMobile } from "../../../lib/use-media-query";
import { treeSurfaceActions } from "../../tree/root";
import { placedNodes, routedEdges } from "../layout/scene";
import { Edges } from "./edges";
import { Legend } from "./legend";
import { Minimap } from "./minimap";
import { PersonNode } from "./person-node";
import { selectInGraph } from "./state";
import { UnionNode } from "./union-node";
import type { LaidOutGraph } from "./use-graph-layout";
import { useMotion, useStagedGraph } from "./use-motion";

const MIN_ZOOM = 0.05;
const MAX_ZOOM = 2;

interface GraphCanvasProps {
  graph: LaidOutGraph;
  focusName: string;
  onFocusPerson: (personId: string) => void;
}

export const GraphCanvas = ({
  graph: latest,
  focusName,
  onFocusPerson,
}: GraphCanvasProps) => {
  const { t } = useTranslation("graph");
  const mobile = useIsMobile();
  const { graph, leaving } = useStagedGraph(latest);
  const { model, layout } = graph;
  const edgesRef = useRef<SVGSVGElement>(null);
  const controller = useMemo(() => createCanvasController(), []);
  const nodes = useMemo(() => placedNodes(model, layout), [model, layout]);
  const edges = useMemo(() => routedEdges(model, layout), [model, layout]);
  const bounds = useMemo(
    () => ({ bottom: layout.height, left: 0, right: layout.width, top: 0 }),
    [layout]
  );
  const names = useMemo(
    () =>
      new Map(
        model.persons.map((person) => [
          person.id,
          person.name || t("common:unnamed"),
        ])
      ),
    [model, t]
  );
  const home = useMemo(() => {
    const box = nodes.find(
      (node) => node.kind === "person" && node.person.isFocus
    )?.box;
    return box
      ? {
          bottom: box.y + box.height,
          left: box.x,
          right: box.x + box.width,
          top: box.y,
        }
      : undefined;
  }, [nodes]);
  const scene = useMemo(() => ({ edges, nodes }), [edges, nodes]);
  const focusId = model.persons.find((person) => person.isFocus)?.id;
  useMotion(scene, focusId, controller, edgesRef);

  return (
    <Canvas
      bounds={bounds}
      controller={controller}
      description={t("canvas.keyboardHint")}
      fitMaxZoom={1}
      home={home}
      homeLabel={t("canvas.home")}
      label={t("canvas.label", { name: focusName })}
      maxZoom={MAX_ZOOM}
      menuActions={treeSurfaceActions}
      minZoom={MIN_ZOOM}
      onBackgroundPress={() => {
        selectInGraph(null);
      }}
      overlay={
        <>
          <div className="absolute start-3 top-3">
            <Legend model={model} />
          </div>
          {mobile ? null : <Minimap layout={layout} nodes={nodes} />}
        </>
      }
    >
      <Edges
        edges={edges}
        height={layout.height}
        leaving={leaving}
        ref={edgesRef}
        width={layout.width}
      />
      {nodes.map((node) =>
        node.kind === "person" ? (
          <PersonNode
            key={node.id}
            leaving={leaving.has(node.id)}
            node={node}
            onFocusPerson={onFocusPerson}
          />
        ) : (
          <UnionNode
            key={node.id}
            leaving={leaving.has(node.id)}
            node={node}
            onFocusPerson={onFocusPerson}
            partners={node.union.partnerIds
              .map((id) => names.get(id))
              .join(" & ")}
          />
        )
      )}
    </Canvas>
  );
};
