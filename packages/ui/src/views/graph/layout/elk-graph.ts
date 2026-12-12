import type {
  ElkExtendedEdge,
  ElkNode,
  ElkPort,
  LayoutOptions,
} from "elkjs/lib/elk-api";

import { EMPTY } from "../model/types";
import type { GraphModel } from "../model/types";
import { SIZES } from "./types";
import type { GraphLayout, LayoutEdge, LayoutNode, Point, Size } from "./types";

/**
 * Root options; the reasoning for each one is in docs/adr/005-graph-layout.md.
 */
export const ELK_ROOT_OPTIONS: LayoutOptions = {
  "elk.algorithm": "layered",
  "elk.direction": "DOWN",
  "elk.edgeRouting": "ORTHOGONAL",
  "elk.layered.considerModelOrder.strategy": "NODES_AND_EDGES",
  "elk.layered.crossingMinimization.forceNodeModelOrder": "true",
  "elk.layered.layering.strategy": "LONGEST_PATH",
  "elk.layered.nodePlacement.bk.fixedAlignment": "BALANCED",
  "elk.layered.nodePlacement.strategy": "BRANDES_KOEPF",
  "elk.layered.spacing.edgeEdgeBetweenLayers": "10",
  "elk.layered.spacing.edgeNodeBetweenLayers": "16",
  "elk.layered.spacing.nodeNodeBetweenLayers": "32",
  "elk.padding": "[top=24,left=24,bottom=24,right=24]",
  "elk.partitioning.activate": "true",
  "elk.separateConnectedComponents": "false",
  "elk.spacing.edgeNode": "16",
  "elk.spacing.nodeNode": "28",
};

const ROOT_ID = "root";
export const northPort = (nodeId: string): string => `${nodeId}:n`;
export const southPort = (nodeId: string): string => `${nodeId}:s`;
/** The port of one partner's line into a union. */
export const partnerPort = (unionId: string, sourceId: string): string =>
  `${northPort(unionId)}:${sourceId}`;

const port = (id: string, side: "NORTH" | "SOUTH"): ElkPort => ({
  height: 1,
  id,
  layoutOptions: { "elk.port.side": side },
  width: 1,
});

const node = (id: string, size: Size, partition: number): ElkNode => ({
  height: size.height,
  id,
  layoutOptions: {
    "elk.partitioning.partition": String(partition),
    "elk.portConstraints": "FIXED_SIDE",
  },
  ports: [port(northPort(id), "NORTH"), port(southPort(id), "SOUTH")],
  width: size.width,
});

const lowestRank = (model: GraphModel): number =>
  Math.min(
    0,
    ...[...model.persons, ...model.unions, ...(model.slots ?? EMPTY)].map(
      ({ rank }) => rank
    )
  );

interface Neighbours {
  /** Places right before a node, the nearest last. */
  before: ElkNode[];
  /** Places right after a node, the nearest last. */
  after: ElkNode[];
}

const PORT_SIZE = 1;

/**
 * A union takes each partner's line at a port of its own, all at the middle
 * of its top: ELK merges every line that meets at one port into one
 * hyperedge with one horizontal track, so with a shared port a person with
 * several unions drew all partners' lines on a single track, where nobody
 * could tell who belongs to which union (docs/adr/005-graph-layout.md).
 */
const unionNode = (
  id: string,
  size: Size,
  partition: number,
  sources: readonly string[]
): ElkNode => {
  const middle = (size.width - PORT_SIZE) / 2;
  const at = (portId: string, side: "NORTH" | "SOUTH"): ElkPort => ({
    ...port(portId, side),
    x: middle,
    y: side === "NORTH" ? -PORT_SIZE : size.height,
  });
  return {
    height: size.height,
    id,
    layoutOptions: {
      "elk.partitioning.partition": String(partition),
      "elk.portConstraints": "FIXED_POS",
    },
    ports: [
      ...sources.map((source) => at(partnerPort(id, source), "NORTH")),
      at(southPort(id), "SOUTH"),
    ],
    width: size.width,
  };
};

/**
 * Persons and empty places in the order ELK keeps within a row: each
 * place right before or after the node it belongs to (a person, or a
 * place named earlier), or first in its row. Of two places at the same
 * side of a node the one named later stands nearer to it.
 */
const rowNodes = (model: GraphModel, base: number): ElkNode[] => {
  const known = new Set(model.persons.map((person) => person.id));
  const beside = new Map<string, Neighbours>();
  /** Places without a node to stand at, the first of the row last. */
  const leading: ElkNode[] = [];
  for (const slot of model.slots ?? EMPTY) {
    const item = node(slot.id, SIZES.slot, (slot.rank - base) * 2);
    const at = slot.beside && known.has(slot.beside.id) ? slot.beside : null;
    if (at) {
      const neighbours = beside.get(at.id) ?? { after: [], before: [] };
      beside.set(at.id, neighbours);
      neighbours[at.side].push(item);
    } else {
      leading.push(item);
    }
    known.add(slot.id);
  }
  const items: ElkNode[] = [];
  const add = (item: ElkNode): void => {
    const neighbours = beside.get(item.id);
    for (const place of neighbours?.before ?? EMPTY) {
      add(place);
    }
    items.push(item);
    for (const place of neighbours?.after.toReversed() ?? EMPTY) {
      add(place);
    }
  };
  for (const place of leading.toReversed()) {
    add(place);
  }
  for (const person of model.persons) {
    add(node(person.id, SIZES.person, (person.rank - base) * 2));
  }
  return items;
};

/**
 * The model as ELK JSON. Every generation is one partition (persons on even
 * rows, their unions on the odd row below), all edges run port to port from
 * a south side to a north side.
 */
export const toElkGraph = (model: GraphModel): ElkNode => {
  const base = lowestRank(model);
  const unions = new Set(model.unions.map((union) => union.id));
  const sourcesOf = new Map<string, string[]>();
  const edges: ElkExtendedEdge[] = model.edges.map((edge) => {
    const intoUnion = unions.has(edge.target);
    if (intoUnion) {
      const sources = sourcesOf.get(edge.target) ?? [];
      sources.push(edge.source);
      sourcesOf.set(edge.target, sources);
    }
    return {
      id: edge.id,
      sources: [southPort(edge.source)],
      targets: [
        intoUnion
          ? partnerPort(edge.target, edge.source)
          : northPort(edge.target),
      ],
    };
  });
  return {
    children: [
      ...rowNodes(model, base),
      ...model.unions.map((union) =>
        unionNode(
          union.id,
          union.pending ? SIZES.joint : SIZES.union,
          (union.rank - base) * 2 + 1,
          sourcesOf.get(union.id) ?? EMPTY
        )
      ),
    ],
    edges,
    id: ROOT_ID,
    layoutOptions: ELK_ROOT_OPTIONS,
  };
};

const toLayoutNode = (child: ElkNode): LayoutNode => ({
  height: child.height ?? 0,
  id: child.id,
  width: child.width ?? 0,
  x: child.x ?? 0,
  y: child.y ?? 0,
});

const toLayoutEdge = (edge: ElkExtendedEdge): LayoutEdge => {
  const points: Point[] = [];
  for (const section of edge.sections ?? []) {
    points.push(
      section.startPoint,
      ...(section.bendPoints ?? []),
      section.endPoint
    );
  }
  return { id: edge.id, points: points.map(({ x, y }) => ({ x, y })) };
};

/** Reads positions and edge routes back from a laid-out ELK graph. */
export const fromElkGraph = (graph: ElkNode): GraphLayout => ({
  edges: (graph.edges ?? []).map(toLayoutEdge),
  height: graph.height ?? 0,
  nodes: (graph.children ?? []).map(toLayoutNode),
  width: graph.width ?? 0,
});
