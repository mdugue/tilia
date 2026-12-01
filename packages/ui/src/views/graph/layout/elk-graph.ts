import type {
  ElkExtendedEdge,
  ElkNode,
  ElkPort,
  LayoutOptions,
} from "elkjs/lib/elk-api";

import type { GraphModel } from "../model/types";
import { DEFAULT_SIZES } from "./types";
import type {
  GraphLayout,
  LayoutEdge,
  LayoutNode,
  LayoutSizes,
  Point,
  Size,
} from "./types";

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

export const ROOT_ID = "root";
export const northPort = (nodeId: string): string => `${nodeId}:n`;
export const southPort = (nodeId: string): string => `${nodeId}:s`;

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

const NO_SLOTS: readonly never[] = [];

const lowestRank = (model: GraphModel): number => {
  let lowest = 0;
  for (const nodes of [model.persons, model.unions, model.slots ?? NO_SLOTS]) {
    for (const { rank } of nodes) {
      lowest = Math.min(lowest, rank);
    }
  }
  return lowest;
};

interface RowItem {
  id: string;
  rank: number;
  size: Size;
}

interface Neighbours {
  /** Places right before a node, the nearest last. */
  before: RowItem[];
  /** Places right after a node, the nearest last. */
  after: RowItem[];
}

/**
 * Persons and empty places in the order ELK keeps within a row: each
 * place right before or after the node it belongs to (a person, or a
 * place named earlier), or first in its row. Of two places at the same
 * side of a node the one named later stands nearer to it.
 */
const rowItems = (model: GraphModel, sizes: LayoutSizes): RowItem[] => {
  const known = new Set(model.persons.map((person) => person.id));
  const beside = new Map<string, Neighbours>();
  /** Places without a node to stand at, the first of the row last. */
  const leading: RowItem[] = [];
  for (const slot of model.slots ?? NO_SLOTS) {
    const item = { id: slot.id, rank: slot.rank, size: sizes.slot };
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
  const items: RowItem[] = [];
  const add = (item: RowItem): void => {
    const neighbours = beside.get(item.id);
    for (const place of neighbours?.before ?? NO_SLOTS) {
      add(place);
    }
    items.push(item);
    for (const place of neighbours?.after.toReversed() ?? NO_SLOTS) {
      add(place);
    }
  };
  for (const place of leading.toReversed()) {
    add(place);
  }
  for (const person of model.persons) {
    add({ id: person.id, rank: person.rank, size: sizes.person });
  }
  return items;
};

/**
 * The model as ELK JSON. Every generation is one partition (persons on even
 * rows, their unions on the odd row below), all edges run port to port from
 * a south side to a north side.
 */
export const toElkGraph = (
  model: GraphModel,
  sizes: LayoutSizes = DEFAULT_SIZES
): ElkNode => {
  const base = lowestRank(model);
  const edges: ElkExtendedEdge[] = model.edges.map((edge) => ({
    id: edge.id,
    sources: [southPort(edge.source)],
    targets: [northPort(edge.target)],
  }));
  return {
    children: [
      ...rowItems(model, sizes).map((item) =>
        node(item.id, item.size, (item.rank - base) * 2)
      ),
      ...model.unions.map((union) =>
        node(
          union.id,
          union.pending ? sizes.joint : sizes.union,
          (union.rank - base) * 2 + 1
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
