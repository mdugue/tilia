import type { ParentRelation } from "@tilia/core";

import { routePath } from "../layout/path";
import type { GraphLayout, LayoutNode, Point } from "../layout/types";
import type {
  ChildEdge,
  GraphModel,
  GraphPerson,
  GraphUnion,
} from "../model/types";
import { personNodeId, unionNodeId } from "../model/types";
import type { GraphSelection } from "./state";

export type GraphNode =
  | { kind: "person"; id: string; box: LayoutNode; person: GraphPerson }
  | { kind: "union"; id: string; box: LayoutNode; union: GraphUnion };

/** The model's persons and unions that the layout placed, with their boxes. */
export const placedNodes = (
  model: GraphModel,
  layout: GraphLayout
): GraphNode[] => {
  const boxes = new Map(layout.nodes.map((node) => [node.id, node]));
  const nodes: GraphNode[] = [];
  for (const person of model.persons) {
    const box = boxes.get(person.id);
    if (box) {
      nodes.push({ box, id: person.id, kind: "person", person });
    }
  }
  for (const union of model.unions) {
    const box = boxes.get(union.id);
    if (box) {
      nodes.push({ box, id: union.id, kind: "union", union });
    }
  }
  return nodes;
};

/** Solid for biological links, one dash pattern per other relation. */
export const DASH_PATTERNS: Record<ParentRelation, string | undefined> = {
  adopted: "7 4",
  biological: undefined,
  foster: "2 4",
  guardian: "10 3 2 3",
  step: "12 5",
  unknown: "1 5",
};

export interface RoutedEdge {
  id: string;
  /** SVG path data in canvas units. */
  d: string;
  /** Set for child links that are not biological: dashed, with a tooltip. */
  relation: ChildEdge | null;
}

/** Without a route (should not happen): bottom of the source to top of the target. */
const straight = (source: LayoutNode, target: LayoutNode): Point[] => [
  { x: source.x + source.width / 2, y: source.y + source.height },
  { x: target.x + target.width / 2, y: target.y },
];

/** Edges whose two ends were placed, with their ELK routes as path data. */
export const routedEdges = (
  model: GraphModel,
  layout: GraphLayout
): RoutedEdge[] => {
  const boxes = new Map(layout.nodes.map((node) => [node.id, node]));
  const routes = new Map(layout.edges.map((edge) => [edge.id, edge.points]));
  const edges: RoutedEdge[] = [];
  for (const edge of model.edges) {
    const source = boxes.get(edge.source);
    const target = boxes.get(edge.target);
    if (source && target) {
      const route = routes.get(edge.id) ?? [];
      const special = edge.kind === "child" && !edge.biological;
      edges.push({
        d: routePath(route.length > 1 ? route : straight(source, target)),
        id: edge.id,
        relation: special ? edge : null,
      });
    }
  }
  return edges;
};

export const selectionOf = (node: GraphNode): GraphSelection =>
  node.kind === "person"
    ? { kind: "person", personId: node.person.personId }
    : { familyId: node.union.familyId, kind: "union" };

export const nodeIdOf = (selection: GraphSelection | null): string | null => {
  if (!selection) {
    return null;
  }
  return selection.kind === "person"
    ? personNodeId(selection.personId)
    : unionNodeId(selection.familyId);
};
