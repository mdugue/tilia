import type { ParentRelation } from "@tilia/core";
import { Position } from "@xyflow/react";
import type { Edge, Node, NodeHandle } from "@xyflow/react";

import type {
  ChildEdge,
  GraphEdge,
  GraphModel,
  GraphPerson,
  GraphUnion,
} from "../model/types";
import type { GraphLayout, LayoutNode, Point } from "./types";

export type PersonFlowNode = Node<{ person: GraphPerson }, "person">;
export type UnionFlowNode = Node<{ union: GraphUnion }, "union">;
export type GraphFlowNode = PersonFlowNode | UnionFlowNode;

export type RouteFlowEdge = Edge<
  {
    points: Point[];
    /** `null` for partner edges. */
    child: ChildEdge | null;
  },
  "route"
>;

export interface FlowElements {
  nodes: GraphFlowNode[];
  edges: RouteFlowEdge[];
}

/** Accessible names; the caller supplies translated text. */
export interface FlowLabels {
  person: (person: GraphPerson) => string;
  union: (union: GraphUnion) => string;
}

export const SOURCE_HANDLE = "s";
export const TARGET_HANDLE = "n";

/** Solid for biological links, one dash pattern per other relation. */
export const DASH_PATTERNS: Record<ParentRelation, string | undefined> = {
  adopted: "7 4",
  biological: undefined,
  foster: "2 4",
  guardian: "10 3 2 3",
  step: "12 5",
  unknown: "1 5",
};

/**
 * Static handle positions: edges to nodes that were never rendered
 * (`onlyRenderVisibleElements`) can be drawn without measuring them.
 */
const handlesOf = (box: LayoutNode): NodeHandle[] => [
  {
    id: TARGET_HANDLE,
    position: Position.Top,
    type: "target",
    x: box.width / 2,
    y: 0,
  },
  {
    id: SOURCE_HANDLE,
    position: Position.Bottom,
    type: "source",
    x: box.width / 2,
    y: box.height,
  },
];

const frame = (box: LayoutNode) => ({
  connectable: false,
  deletable: false,
  draggable: false,
  handles: handlesOf(box),
  height: box.height,
  position: { x: box.x, y: box.y },
  width: box.width,
});

const toEdge = (edge: GraphEdge, points: Point[]): RouteFlowEdge => {
  const child = edge.kind === "child" ? edge : null;
  const dash = child ? DASH_PATTERNS[child.relation] : undefined;
  return {
    data: { child, points },
    deletable: false,
    focusable: false,
    id: edge.id,
    selectable: false,
    source: edge.source,
    sourceHandle: SOURCE_HANDLE,
    style: dash ? { strokeDasharray: dash } : undefined,
    target: edge.target,
    targetHandle: TARGET_HANDLE,
    type: "route",
  };
};

/**
 * Model + layout → React Flow elements. Pure; ids are the model's stable
 * ids, so React Flow moves existing nodes instead of remounting them.
 */
export const toFlowElements = (
  model: GraphModel,
  layout: GraphLayout,
  labels: FlowLabels
): FlowElements => {
  const boxes = new Map(layout.nodes.map((node) => [node.id, node]));
  const routes = new Map(layout.edges.map((edge) => [edge.id, edge.points]));
  const nodes: GraphFlowNode[] = [];
  for (const person of model.persons) {
    const box = boxes.get(person.id);
    if (box) {
      nodes.push({
        ...frame(box),
        ariaLabel: labels.person(person),
        data: { person },
        id: person.id,
        type: "person",
      });
    }
  }
  for (const union of model.unions) {
    const box = boxes.get(union.id);
    if (box) {
      nodes.push({
        ...frame(box),
        ariaLabel: labels.union(union),
        data: { union },
        id: union.id,
        type: "union",
      });
    }
  }
  const shown = new Set(nodes.map((node) => node.id));
  const edges = model.edges
    .filter((edge) => shown.has(edge.source) && shown.has(edge.target))
    .map((edge) => toEdge(edge, routes.get(edge.id) ?? []));
  return { edges, nodes };
};
