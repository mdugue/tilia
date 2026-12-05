import { toDiagram } from "tree-utile/diagram";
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
  /** 0 is the oldest generation on the path, counting downwards. */
  row: number;
  column: number;
}

/**
 * From parents to one child. Parents who are a couple share one link that
 * starts between them (`from`); where the parents are not recorded, `from`
 * is the place they would take and `parentIds` is empty.
 */
export interface DiagramParentLink {
  kind: "parent";
  parentIds: string[];
  childId: string;
  from: { row: number; column: number };
  /** The link where it is not a birth link (adopted, foster, ...). */
  relation: ParentRelation | null;
}

export interface DiagramCoupleLink {
  kind: "couple";
  fromId: string;
  toId: string;
  dissolved: boolean;
}

export type DiagramLink = DiagramParentLink | DiagramCoupleLink;

/**
 * A relationship on a grid: one row per generation, the oldest on top, and
 * the persons from left to right in the order the path visits them. Any
 * path fits, also one that climbs and descends several times and crosses
 * couples on the way.
 */
export interface PathDiagram {
  fromId: string;
  toId: string;
  rows: number;
  columns: number;
  persons: DiagramPerson[];
  links: DiagramLink[];
}

const MARKED: Partial<Record<ParentLink, ParentRelation>> = {
  adoptive: "adopted",
  foster: "foster",
  guardian: "guardian",
  step: "step",
};

export const buildPathDiagram = (relation: Relation): PathDiagram => {
  const { nodes, edges } = toDiagram(relation.path);
  const paths = new Map(
    waypoints(relation.path).map((point) => [point.person.id, point.path])
  );
  const peak = Math.max(...nodes.map((node) => node.generation));
  const place = new Map(
    nodes.map((node) => [
      node.id,
      { column: node.column, row: peak - node.generation },
    ])
  );
  const persons: DiagramPerson[] = nodes
    .filter((node) => !isPlaceholderId(node.id))
    .map((node) => ({
      column: node.column,
      path: paths.get(node.id) ?? relation.path,
      personId: node.id,
      role: node.role,
      row: peak - node.generation,
    }));

  const parentsOf = new Map<string, { id: string; link: ParentLink }[]>();
  const links: DiagramLink[] = [];
  for (const edge of edges) {
    if (edge.kind === "couple") {
      links.push({
        dissolved: edge.state === "dissolved",
        fromId: edge.from,
        kind: "couple",
        toId: edge.to,
      });
    } else {
      const parents = parentsOf.get(edge.to) ?? [];
      parents.push({ id: edge.from, link: edge.link });
      parentsOf.set(edge.to, parents);
    }
  }
  const couples = new Set(
    links.flatMap((link) =>
      link.kind === "couple" ? [`${link.fromId}|${link.toId}`] : []
    )
  );
  for (const parents of parentsOf.values()) {
    const [first, second] = parents
      .map((parent) => parent.id)
      .filter((personId) => !isPlaceholderId(personId));
    // The two parents in whom both lines meet are a couple as well.
    if (first && second && !couples.has(`${first}|${second}`)) {
      couples.add(`${first}|${second}`);
      links.push({
        dissolved: false,
        fromId: first,
        kind: "couple",
        toId: second,
      });
    }
  }
  for (const [childId, parents] of parentsOf) {
    const spots = parents.flatMap((parent) => place.get(parent.id) ?? []);
    const columns = spots.map((spot) => spot.column);
    const marked = parents.find((parent) => MARKED[parent.link]);
    links.push({
      childId,
      from: {
        column: (Math.min(...columns) + Math.max(...columns)) / 2,
        row: spots[0]?.row ?? 0,
      },
      kind: "parent",
      parentIds: parents
        .map((parent) => parent.id)
        .filter((personId) => !isPlaceholderId(personId)),
      relation: marked ? (MARKED[marked.link] ?? null) : null,
    });
  }

  return {
    columns: Math.max(...nodes.map((node) => node.column)) + 1,
    fromId: relation.path.ego.id,
    links,
    persons,
    rows: peak - Math.min(...nodes.map((node) => node.generation)) + 1,
    toId:
      nodes.find((node) => node.role === "alter")?.id ?? relation.path.ego.id,
  };
};
