import { toDiagram } from "tree-utile/diagram";
import type { DiagramNode } from "tree-utile/diagram";
import { waypoints } from "tree-utile/type";
import type { ParentLink } from "tree-utile/type";

import type { ParentRelation } from "../schema";
import { isPlaceholderId } from "./kin-data";
import type { Relation, RelationPath } from "./relations";

export interface DiagramPerson {
  personId: string;
  role: "ego" | "alter" | "link" | "apex";
  /** Path from the first person to this one; names what this one is. */
  path: RelationPath;
}

export interface DiagramRow {
  /** Persons of one generation in path order; neighbours are partners. */
  persons: DiagramPerson[];
  /** The person whose parent link leads to the row above. */
  lineageId: string;
  /** That link where it is not a birth link (adopted, foster, ...). */
  relationUp: ParentRelation | null;
}

/**
 * A relationship as a "V": the common ancestors (or the couple that links
 * two lines) on top, the first person's line on the left and the other
 * one's on the right, both listed from the top down. Either side is empty
 * for direct lines.
 */
export interface PathDiagram {
  fromId: string;
  toId: string;
  top: DiagramPerson[];
  left: DiagramRow[];
  right: DiagramRow[];
}

const MARKED: Partial<Record<ParentLink, ParentRelation>> = {
  adoptive: "adopted",
  foster: "foster",
  guardian: "guardian",
  step: "step",
};

type Node = DiagramNode<string>;

/** Consecutive nodes of one generation (partner hops) form a group. */
const groupByGeneration = (nodes: Node[]): Node[][] => {
  const groups: Node[][] = [];
  for (const node of nodes) {
    const current = groups.at(-1);
    if (current && current[0]?.generation === node.generation) {
      current.push(node);
    } else {
      groups.push([node]);
    }
  }
  return groups;
};

export const buildPathDiagram = (relation: Relation): PathDiagram => {
  const { nodes, edges } = toDiagram(relation.path);
  const paths = new Map(
    waypoints(relation.path).map((point) => [point.person.id, point.path])
  );
  const toPerson = (node: Node): DiagramPerson => ({
    path: paths.get(node.id) ?? relation.path,
    personId: node.id,
    role: node.role,
  });
  const relationUp = (personId: string): ParentRelation | null => {
    for (const edge of edges) {
      if (edge.kind === "parent" && edge.to === personId && MARKED[edge.link]) {
        return MARKED[edge.link] ?? null;
      }
    }
    return null;
  };
  const toRow = (group: Node[], lineage: Node | undefined): DiagramRow => ({
    lineageId: lineage?.id ?? "",
    persons: group.map(toPerson),
    relationUp: lineage ? relationUp(lineage.id) : null,
  });

  const peak = Math.max(...nodes.map((node) => node.generation));
  const firstTop = nodes.findIndex((node) => node.generation === peak);
  const before = nodes.slice(0, firstTop);
  const after = nodes.slice(firstTop).filter((node) => node.generation < peak);
  const fromId = relation.path.ego.id;
  return {
    fromId,
    left: groupByGeneration(before)
      .map((group) => toRow(group, group.at(-1)))
      .toReversed(),
    right: groupByGeneration(after).map((group) => toRow(group, group[0])),
    toId: nodes.find((node) => node.role === "alter")?.id ?? fromId,
    top: nodes
      .filter((node) => node.generation === peak && !isPlaceholderId(node.id))
      .map(toPerson),
  };
};
