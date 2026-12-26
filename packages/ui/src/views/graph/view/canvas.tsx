import { useMemo, useRef } from "react";

import { createCanvasController } from "../../../components/canvas/canvas";
import { Canvas } from "../../../components/canvas/canvas-parts";
import { previewHeld } from "../../../components/person-card";
import { useTranslation } from "../../../i18n";
import { useIsMobile } from "../../../lib/use-media-query";
import { useSnapshot } from "../../../state/app";
import { useBoxDetail } from "../../family/person-box";
import type { BoxDetail } from "../../family/person-size";
import { useTints } from "../../family/tints";
import type { TintOf } from "../../family/tints";
import type { CircleSize } from "../../person/circle";
import { useCarried } from "../../tree/carry";
import { showAmongAll, treeSurfaceActions, useTreeHref } from "../../tree/root";
import { placedNodes, routedEdges } from "../layout/scene";
import type { GraphNode } from "../layout/scene";
import { circleOverlay, CircleThreads, threadArcs } from "./circle";
import type { CircleThread } from "./circle";
import { Edges } from "./edges";
import { Legend } from "./legend";
import { Minimap } from "./minimap";
import { rectOf } from "./node-shell";
import { PersonNode } from "./person-node";
import { PendingUnion, SlotNode } from "./slot-node";
import { useGraphLook, useSelectedUnion } from "./state";
import { UnionNode } from "./union-node";
import type { LaidOutGraph } from "./use-graph-layout";
import { useMotion, useStagedGraph } from "./use-motion";

const MIN_ZOOM = 0.05;
const MAX_ZOOM = 2;
const NO_THREADS: CircleThread[] = [];

/** What the nodes need to know beyond the model. */
interface NodeLook {
  hrefOf: (personId: string) => string;
  selectedUnion: string | null;
  /** Display names by person node id, to name a union by its partners. */
  names: ReadonlyMap<string, string>;
  detail: BoxDetail;
  tintOf: TintOf;
  /** Circle sizes by person id, while the tree shows them. */
  circles: ReadonlyMap<string, CircleSize> | null;
}

/*
 * The nodes are memoised and get plain values, so a new address or another
 * picked union renders only the nodes it changes.
 */
const nodeElement = (node: GraphNode, leaving: boolean, look: NodeLook) => {
  if (node.kind === "person") {
    const { personId } = node.person;
    return (
      <PersonNode
        circle={look.circles?.get(personId)}
        detail={look.detail}
        href={look.hrefOf(personId)}
        key={node.id}
        leaving={leaving}
        node={node}
        tint={look.tintOf(personId)}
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
  const { shown, leaving } = useStagedGraph(latest);
  const { model, layout } = shown;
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
          person.name || t("common:unnamedPerson"),
        ])
      ),
    [model, t]
  );
  const focus = model.persons.find((person) => person.isFocus);
  const focusId = focus?.id;
  const home = useMemo(() => {
    const box = nodes.find((node) => node.id === focusId)?.box;
    return box && rectOf(box);
  }, [nodes, focusId]);
  const scene = useMemo(() => ({ edges, nodes }), [edges, nodes]);
  const snapshot = useSnapshot();
  const { includeCircle } = useGraphLook();
  const personIds = useMemo(
    () => model.persons.map((person) => person.personId),
    [model]
  );
  const overlay = useMemo(
    () => (includeCircle ? circleOverlay(snapshot, personIds) : null),
    [includeCircle, snapshot, personIds]
  );
  const circles = overlay?.sizes ?? null;
  const threads = overlay?.threads ?? NO_THREADS;
  const arcs = useMemo(() => threadArcs(threads, nodes), [threads, nodes]);
  const { detail, onView } = useBoxDetail();
  const look: NodeLook = {
    circles,
    detail,
    hrefOf: useTreeHref(),
    names,
    selectedUnion: useSelectedUnion(),
    tintOf: useTints(),
  };
  useMotion(scene, focusId, model.slots !== undefined, controller, edgesRef);
  useCarried(edgesRef, "[data-motion-id]");

  // Drawn where the tree has arrived, not while it glides there.
  const showThreads = leaving.size === 0 && threads.length > 0;
  return (
    <Canvas
      bounds={bounds}
      controller={controller}
      description={t("canvas.keyboardHint")}
      fitMaxZoom={1}
      home={home}
      homeLabel={t("canvas.home")}
      keyStrip
      label={t("canvas.label", { name: focusName })}
      maxZoom={MAX_ZOOM}
      menuActions={treeSurfaceActions}
      minZoom={MIN_ZOOM}
      onHold={previewHeld}
      onView={onView}
      onZoomedOut={model.slots ? undefined : showAmongAll}
      overlay={
        <>
          <div className="absolute start-3 top-3">
            <Legend model={model} threads={showThreads} />
          </div>
          {/* While the tree is edited every place on it is worked on: no map over it. */}
          {mobile || model.slots ? null : (
            <Minimap layout={layout} nodes={nodes} />
          )}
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
      {showThreads ? (
        <CircleThreads
          part="line"
          height={layout.height}
          nodes={nodes}
          rootId={focus?.personId}
          arcs={arcs}
          threads={threads}
          width={layout.width}
        />
      ) : null}
      {nodes.map((node) => nodeElement(node, leaving.has(node.id), look))}
      {showThreads ? (
        <CircleThreads
          part="words"
          height={layout.height}
          nodes={nodes}
          rootId={focus?.personId}
          arcs={arcs}
          threads={threads}
          width={layout.width}
        />
      ) : null}
    </Canvas>
  );
};
