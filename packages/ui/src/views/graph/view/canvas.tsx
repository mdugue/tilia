import { useMemo, useRef } from "react";

import { createCanvasController } from "../../../components/canvas/canvas";
import { Canvas } from "../../../components/canvas/canvas-parts";
import { previewHeld } from "../../../components/person-card";
import { useTranslation } from "../../../i18n";
import { useIsMobile } from "../../../lib/use-media-query";
import { useRoute } from "../../../state/router";
import { treeSurfaceActions, useTreeHref } from "../../tree/root";
import { placedNodes, routedEdges } from "../layout/scene";
import type { GraphNode } from "../layout/scene";
import { branchKey } from "../model/types";
import { Edges } from "./edges";
import { Legend } from "./legend";
import { Minimap } from "./minimap";
import { PersonNode } from "./person-node";
import { PendingUnion, SlotNode } from "./slot-node";
import { useSelectedUnion } from "./state";
import { UnionNode } from "./union-node";
import type { LaidOutGraph } from "./use-graph-layout";
import { useMotion, useStagedGraph } from "./use-motion";

const MIN_ZOOM = 0.05;
const MAX_ZOOM = 2;
const NO_BRANCHES: readonly string[] = [];

/** What the address and the picked union say about the nodes. */
interface NodeLook {
  hrefOf: (personId: string) => string;
  opened: readonly string[];
  selectedUnion: string | null;
  /** Display names by person node id, to name a union by its partners. */
  names: ReadonlyMap<string, string>;
}

/*
 * The nodes are memoised and get plain values, so a new address or another
 * pointed node renders only the nodes it changes.
 */
const nodeElement = (node: GraphNode, leaving: boolean, look: NodeLook) => {
  if (node.kind === "person") {
    const { personId } = node.person;
    return (
      <PersonNode
        downOpened={look.opened.includes(branchKey("down", personId))}
        href={look.hrefOf(personId)}
        key={node.id}
        leaving={leaving}
        node={node}
        upOpened={look.opened.includes(branchKey("up", personId))}
      />
    );
  }
  if (node.kind === "slot") {
    return <SlotNode key={node.id} leaving={leaving} node={node} />;
  }
  if (node.union.pending) {
    return <PendingUnion key={node.id} leaving={leaving} node={node} />;
  }
  return (
    <UnionNode
      key={node.id}
      leaving={leaving}
      node={node}
      partners={node.union.partnerIds
        .map((id) => look.names.get(id))
        .join(" & ")}
      selected={look.selectedUnion === node.union.familyId}
    />
  );
};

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
  const route = useRoute();
  const look: NodeLook = {
    hrefOf: useTreeHref(),
    names,
    opened: (route.view === "tree" ? route.open : undefined) ?? NO_BRANCHES,
    selectedUnion: useSelectedUnion(),
  };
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
        focusId={focusId}
        height={layout.height}
        leaving={leaving}
        model={model}
        ref={edgesRef}
        width={layout.width}
      />
      {nodes.map((node) => nodeElement(node, leaving.has(node.id), look))}
    </Canvas>
  );
};
