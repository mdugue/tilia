import { Background, Controls, MiniMap, Panel, ReactFlow } from "@xyflow/react";
import type { EdgeTypes, NodeTypes } from "@xyflow/react";
import { useMemo, useRef } from "react";

import { useTranslation } from "../../../i18n";
import { useIsMobile } from "../../../lib/use-media-query";
import { toFlowElements } from "../layout/flow";
import type { FlowLabels, GraphFlowNode, RouteFlowEdge } from "../layout/flow";
import type { GraphModel } from "../model/types";
import { Legend } from "./legend";
import { PersonNode } from "./person-node";
import { RouteEdge } from "./route-edge";
import { nodeIdOf, selectionOf } from "./selection";
import { selectInGraph, useGraphView } from "./state";
import { UnionNode } from "./union-node";
import type { LaidOutGraph } from "./use-graph-layout";
import { useGraphKeyboard } from "./use-keyboard";
import { FIT_OPTIONS, useViewportSync } from "./use-viewport";

const NODE_TYPES: NodeTypes = { person: PersonNode, union: UnionNode };
const EDGE_TYPES: EdgeTypes = { route: RouteEdge };
const MIN_ZOOM = 0.05;
const MAX_ZOOM = 2;

/**
 * Tilia tokens for React Flow's variables, node glide between layouts and
 * phone-sized controls — all scoped to this view's root element.
 */
const CANVAS_CLASS = [
  "tilia-graph [color-scheme:inherit]",
  "[--xy-background-color:var(--ui-background)]",
  "[--xy-background-pattern-color:var(--ui-border)]",
  "[--xy-edge-stroke:var(--ui-input)]",
  "[--xy-edge-stroke-width:1.5]",
  "[--xy-minimap-background-color:var(--tilia-elevated)]",
  "[--xy-minimap-mask-background-color:color-mix(in_srgb,var(--ui-muted)_75%,transparent)]",
  "[--xy-controls-button-background-color:var(--tilia-elevated)]",
  "[--xy-controls-button-background-color-hover:var(--ui-muted)]",
  "[--xy-controls-button-color:var(--ui-foreground)]",
  "[--xy-controls-button-color-hover:var(--ui-foreground)]",
  "[--xy-controls-button-border-color:var(--ui-border)]",
  "[&_.react-flow__node]:transition-transform [&_.react-flow__node]:duration-[240ms] [&_.react-flow__node]:ease-linear",
  "[&_.react-flow__edges]:transition-opacity [&[data-settling]_.react-flow__edges]:opacity-0 [&[data-settling]_.react-flow__edges]:transition-none",
  "max-md:[&_.react-flow__controls-button]:size-11",
].join(" ");

const SEX_COLOR = {
  F: "var(--tilia-sex-f)",
  M: "var(--tilia-sex-m)",
  U: "var(--tilia-sex-u)",
  X: "var(--tilia-sex-x)",
} as const;

const miniMapColor = (node: GraphFlowNode): string =>
  node.type === "person"
    ? SEX_COLOR[node.data.person.sex]
    : "var(--ui-muted-foreground)";

const useFlowLabels = (model: GraphModel): FlowLabels => {
  const { t } = useTranslation("graph");
  return useMemo(() => {
    const names = new Map(
      model.persons.map((person) => [
        person.id,
        person.name || t("common:unnamed"),
      ])
    );
    return {
      person: (person) =>
        [
          names.get(person.id),
          person.lifespan,
          person.isFocus ? t("node.focusSuffix") : "",
        ]
          .filter(Boolean)
          .join(", "),
      union: (union) =>
        t(
          union.marriageYear === null
            ? "node.unionLabel"
            : "node.unionLabelYear",
          {
            partners:
              union.partnerIds.map((id) => names.get(id)).join(" & ") ||
              t("node.unknownPartner"),
            type: t(`domain:familyType.${union.type}`),
            year: union.marriageYear,
          }
        ),
    };
  }, [model, t]);
};

interface GraphCanvasProps {
  graph: LaidOutGraph;
  focusName: string;
  onFocusPerson: (personId: string) => void;
}

export const GraphCanvas = ({
  graph,
  focusName,
  onFocusPerson,
}: GraphCanvasProps) => {
  const { t } = useTranslation("graph");
  const mobile = useIsMobile();
  const rootRef = useRef<HTMLDivElement>(null);
  const labels = useFlowLabels(graph.model);
  const elements = useMemo(
    () => toFlowElements(graph.model, graph.layout, labels),
    [graph, labels]
  );
  const selectedId = useGraphView((state) => nodeIdOf(state.selection));
  // Only the (de)selected nodes get a new identity; the rest stay memoised.
  const nodes = useMemo(
    () =>
      elements.nodes.map((node) =>
        node.id === selectedId ? { ...node, selected: true } : node
      ),
    [elements, selectedId]
  );
  const nodesById = useMemo(
    () => new Map(elements.nodes.map((node) => [node.id, node])),
    [elements]
  );
  useViewportSync(graph, rootRef);
  const onKeyDownCapture = useGraphKeyboard({
    layout: graph.layout,
    nodes: nodesById,
    onFocusPerson,
    rootRef,
  });

  return (
    <ReactFlow<GraphFlowNode, RouteFlowEdge>
      ref={rootRef}
      aria-label={t("canvas.label", { name: focusName })}
      aria-description={t("canvas.keyboardHint")}
      className={CANVAS_CLASS}
      nodes={nodes}
      edges={elements.edges}
      nodeTypes={NODE_TYPES}
      edgeTypes={EDGE_TYPES}
      fitView
      fitViewOptions={FIT_OPTIONS}
      minZoom={MIN_ZOOM}
      maxZoom={MAX_ZOOM}
      nodesDraggable={false}
      nodesConnectable={false}
      nodesFocusable
      edgesFocusable={false}
      elementsSelectable
      onlyRenderVisibleElements
      panOnScroll
      zoomOnPinch
      zoomOnDoubleClick={false}
      deleteKeyCode={null}
      selectionKeyCode={null}
      multiSelectionKeyCode={null}
      onKeyDownCapture={onKeyDownCapture}
      onNodeClick={(_event, node) => {
        selectInGraph(selectionOf(node));
      }}
      onNodeDoubleClick={(_event, node) => {
        if (node.type === "person") {
          onFocusPerson(node.data.person.personId);
        }
      }}
      onPaneClick={() => {
        selectInGraph(null);
      }}
    >
      <Background />
      <Controls
        showInteractive={false}
        orientation={mobile ? "horizontal" : "vertical"}
      />
      {mobile ? null : (
        <MiniMap<GraphFlowNode>
          pannable
          zoomable
          ariaLabel={t("canvas.minimap")}
          nodeColor={miniMapColor}
          nodeBorderRadius={6}
        />
      )}
      <Panel position="top-left">
        <Legend model={graph.model} />
      </Panel>
    </ReactFlow>
  );
};
