import { memo, useMemo, useRef } from "react";

import { createCanvasController } from "../../../components/canvas/canvas";
import { Canvas } from "../../../components/canvas/canvas-parts";
import { previewHeld } from "../../../components/person-card";
import { useTranslation } from "../../../i18n";
import { useIsMobile } from "../../../lib/use-media-query";
import { treeSurfaceActions } from "../../tree/root";
import { placedNodes, routedEdges } from "../layout/scene";
import type { GraphNode } from "../layout/scene";
import { trailBetween } from "../model/trail";
import { Edges } from "./edges";
import { Legend } from "./legend";
import { Minimap } from "./minimap";
import { PersonNode } from "./person-node";
import { PendingUnion, SlotNode } from "./slot-node";
import { NO_KEYS, useGraphView } from "./state";
import { UnionNode } from "./union-node";
import type { LaidOutGraph } from "./use-graph-layout";
import { useMotion, useStagedGraph } from "./use-motion";

const MIN_ZOOM = 0.05;
const MAX_ZOOM = 2;

interface TreeNodeProps {
  node: GraphNode;
  leaving: boolean;
  /** Display names by person node id, to name a union by its partners. */
  names: ReadonlyMap<string, string>;
}

const TreeNodeView = ({ node, leaving, names }: TreeNodeProps) => {
  if (node.kind === "person") {
    return <PersonNode leaving={leaving} node={node} />;
  }
  if (node.kind === "slot") {
    return <SlotNode leaving={leaving} node={node} />;
  }
  if (node.union.pending) {
    return <PendingUnion leaving={leaving} node={node} />;
  }
  return (
    <UnionNode
      leaving={leaving}
      node={node}
      partners={node.union.partnerIds.map((id) => names.get(id)).join(" & ")}
    />
  );
};

/** Memoised: the canvas renders anew whenever another node is pointed at. */
const TreeNode = memo(TreeNodeView);

interface GraphCanvasProps {
  graph: LaidOutGraph;
  focusName: string;
}

export const GraphCanvas = ({ graph: latest, focusName }: GraphCanvasProps) => {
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
  // Resting on a person shows how they hang together with the focus person.
  const pointedId = useGraphView((state) => state.pointedId);
  const trail = useMemo(
    () =>
      pointedId && focusId ? trailBetween(model, pointedId, focusId) : NO_KEYS,
    [model, pointedId, focusId]
  );
  useMotion(scene, focusId, model.slots !== undefined, controller, edgesRef);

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
      onHold={previewHeld}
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
        trail={trail}
        width={layout.width}
      />
      {nodes.map((node) => (
        <TreeNode
          key={node.id}
          leaving={leaving.has(node.id)}
          names={names}
          node={node}
        />
      ))}
    </Canvas>
  );
};
