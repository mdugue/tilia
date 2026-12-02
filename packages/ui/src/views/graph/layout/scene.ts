import type { ParentRelation } from "@tilia/core";

import type {
  ChildEdge,
  GraphModel,
  GraphPerson,
  GraphSlot,
  GraphUnion,
} from "../model/types";
import { routePath } from "./path";
import type { GraphLayout, LayoutNode, Point } from "./types";

export type GraphNode =
  | { kind: "person"; id: string; box: LayoutNode; person: GraphPerson }
  | { kind: "union"; id: string; box: LayoutNode; union: GraphUnion }
  | { kind: "slot"; id: string; box: LayoutNode; slot: GraphSlot };

/**
 * The model's persons, unions and empty places that the layout placed,
 * with their boxes.
 */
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
  for (const slot of model.slots ?? []) {
    const box = boxes.get(slot.id);
    if (box) {
      nodes.push({ box, id: slot.id, kind: "slot", slot });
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
  /** The route in canvas units: start, bends, end. */
  points: Point[];
  /** The route as SVG path data. */
  d: string;
  /** Set for child links that are not biological: dashed, with a tooltip. */
  relation: ChildEdge | null;
  /** The line of an empty place: nothing is connected there yet. */
  pending: boolean;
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
      const points = route.length > 1 ? route : straight(source, target);
      const special = edge.kind === "child" && edge.relation !== "biological";
      edges.push({
        d: routePath(points),
        id: edge.id,
        pending: edge.kind === "slot",
        points,
        relation: special ? edge : null,
      });
    }
  }
  return edges;
};
