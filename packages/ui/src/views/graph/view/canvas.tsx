import { useMemo, useRef } from "react";

import { createCanvasController } from "../../../components/canvas/canvas";
import { Canvas } from "../../../components/canvas/canvas-parts";
import { useTranslation } from "../../../i18n";
import { useIsMobile } from "../../../lib/use-media-query";
import type { GraphModel } from "../model/types";
import { Edges } from "./edges";
import { Legend } from "./legend";
import { Minimap } from "./minimap";
import type { NodeActions } from "./node-shell";
import { PersonNode } from "./person-node";
import { nodeIdOf, placedNodes, routedEdges, selectionOf } from "./scene";
import type { GraphNode } from "./scene";
import { selectInGraph, useGraphView } from "./state";
import { UnionNode } from "./union-node";
import type { LaidOutGraph } from "./use-graph-layout";
import { useGraphKeyboard } from "./use-keyboard";
import { useViewportSync } from "./use-viewport";

const MIN_ZOOM = 0.05;
const MAX_ZOOM = 2;
const FIT_PADDING = 32;

/** Accessible names of the nodes. */
const useNodeLabels = (model: GraphModel): ((node: GraphNode) => string) => {
  const { t } = useTranslation("graph");
  return useMemo(() => {
    const names = new Map(
      model.persons.map((person) => [
        person.id,
        person.name || t("common:unnamed"),
      ])
    );
    return (node) => {
      if (node.kind === "person") {
        const { person } = node;
        return [
          names.get(person.id),
          person.lifespan,
          person.isFocus ? t("node.focusSuffix") : "",
        ]
          .filter(Boolean)
          .join(", ");
      }
      const { union } = node;
      return t(
        union.marriageYear === null ? "node.unionLabel" : "node.unionLabelYear",
        {
          partners:
            union.partnerIds.map((id) => names.get(id)).join(" & ") ||
            t("node.unknownPartner"),
          type: t(`domain:familyType.${union.type}`),
          year: union.marriageYear,
        }
      );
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
  const { model, layout } = graph;
  const controller = useMemo(() => createCanvasController(), []);
  const edgesRef = useRef<SVGSVGElement>(null);
  const nodes = useMemo(() => placedNodes(model, layout), [model, layout]);
  const edges = useMemo(() => routedEdges(model, layout), [model, layout]);
  const bounds = useMemo(
    () => ({ bottom: layout.height, left: 0, right: layout.width, top: 0 }),
    [layout]
  );
  const labelOf = useNodeLabels(model);
  const selectedId = useGraphView((state) => nodeIdOf(state.selection));
  useViewportSync(graph, controller, edgesRef);
  const keyboard = useGraphKeyboard(layout, onFocusPerson);
  // One identity for every render, so only (de)selected nodes render again.
  const actions = useMemo<NodeActions>(
    () => ({
      ...keyboard,
      focusPerson: onFocusPerson,
      select: (node) => {
        selectInGraph(selectionOf(node));
      },
    }),
    [keyboard, onFocusPerson]
  );

  return (
    <Canvas
      bounds={bounds}
      controller={controller}
      description={t("canvas.keyboardHint")}
      fitMaxZoom={1}
      fitPadding={FIT_PADDING}
      label={t("canvas.label", { name: focusName })}
      maxZoom={MAX_ZOOM}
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
        ref={edgesRef}
        width={layout.width}
      />
      {nodes.map((node) =>
        node.kind === "person" ? (
          <PersonNode
            actions={actions}
            key={node.id}
            label={labelOf(node)}
            node={node}
            selected={node.id === selectedId}
          />
        ) : (
          <UnionNode
            actions={actions}
            key={node.id}
            label={labelOf(node)}
            node={node}
            selected={node.id === selectedId}
          />
        )
      )}
    </Canvas>
  );
};
