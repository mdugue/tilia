import type {
  ElkExtendedEdge,
  ElkNode,
  ElkPort,
  LayoutOptions,
} from "elkjs/lib/elk-api";

import { EMPTY } from "../model/types";
import type { GraphModel } from "../model/types";
import { tidy } from "./route";
import { asidesOf, blocksOf } from "./stack";
import type { Block } from "./stack";
import { SIZES } from "./types";
import type { GraphLayout, LayoutEdge, Point } from "./types";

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
  "elk.spacing.nodeNode": "24",
};

const ROOT_ID = "root";
export const northPort = (nodeId: string): string => `${nodeId}:n`;
export const southPort = (nodeId: string): string => `${nodeId}:s`;
/** The port of one partner's line into a union that is no seam of a block. */
export const partnerPort = (unionId: string, sourceId: string): string =>
  `${northPort(unionId)}:${sourceId}`;

const PORT_SIZE = 1;

const portAt = (
  id: string,
  side: "NORTH" | "SOUTH",
  x: number,
  height: number
): ElkPort => ({
  height: PORT_SIZE,
  id,
  layoutOptions: { "elk.port.side": side },
  width: PORT_SIZE,
  x: x - PORT_SIZE / 2,
  y: side === "NORTH" ? -PORT_SIZE : height,
});

const lowestRank = (model: GraphModel): number =>
  Math.min(
    0,
    ...[...model.persons, ...model.unions, ...(model.slots ?? EMPTY)].map(
      ({ rank }) => rank
    )
  );

const middleOf = (block: Block): number =>
  block.entries.get(block.id)?.x ?? block.width / 2;

/** A block of partners, or somebody alone: one node with a port per line. */
const blockNode = (block: Block, partition: number): ElkNode => ({
  height: block.height,
  id: block.id,
  layoutOptions: {
    // Whoever stands first in the blocks of a generation is on one line.
    "elk.alignment": "TOP",
    "elk.partitioning.partition": String(partition),
    "elk.portConstraints": "FIXED_POS",
  },
  ports: [
    // One port for all of them: their lines meet over the middle.
    portAt(northPort(block.id), "NORTH", middleOf(block), block.height),
    ...[...block.exits].map(([id, { x }]) =>
      portAt(southPort(id), "SOUTH", x, block.height)
    ),
  ],
  width: block.width,
});

/**
 * A union that is no seam takes each partner's line at a port of its own, all
 * at the middle of its top: ELK merges every line that meets at one port into
 * one hyperedge with one horizontal track, so with a shared port a person
 * with several unions drew all partners' lines on a single track, where
 * nobody could tell who belongs to which union (docs/adr/005-graph-layout.md).
 */
const unionNode = (
  id: string,
  { height, width }: { height: number; width: number },
  partition: number,
  sources: readonly string[]
): ElkNode => ({
  height,
  id,
  layoutOptions: {
    "elk.partitioning.partition": String(partition),
    "elk.portConstraints": "FIXED_POS",
  },
  ports: [
    ...sources.map((source) =>
      portAt(partnerPort(id, source), "NORTH", width / 2, height)
    ),
    portAt(southPort(id), "SOUTH", width / 2, height),
  ],
  width,
});

interface Neighbours {
  /** Places right before somebody, the nearest last. */
  before: string[];
  /** Places right after somebody, the nearest last. */
  after: string[];
}

/**
 * Persons and empty places in the order ELK keeps within a row: each
 * place right before or after the node it belongs to (a person, or a
 * place named earlier), or first in its row. Of two places at the same
 * side of a node the one named later stands nearer to it.
 */
const inRowOrder = (model: GraphModel): string[] => {
  const known = new Set(model.persons.map((person) => person.id));
  const beside = new Map<string, Neighbours>();
  /** Places without a node to stand at, the first of the row last. */
  const leading: string[] = [];
  for (const { beside: next, id } of model.slots ?? EMPTY) {
    if (next && known.has(next.id)) {
      const neighbours = beside.get(next.id) ?? { after: [], before: [] };
      beside.set(next.id, neighbours);
      neighbours[next.side].push(id);
    } else {
      leading.push(id);
    }
    known.add(id);
  }
  const ids: string[] = [];
  const add = (id: string): void => {
    const neighbours = beside.get(id);
    for (const place of neighbours?.before ?? EMPTY) {
      add(place);
    }
    ids.push(id);
    for (const place of neighbours?.after.toReversed() ?? EMPTY) {
      add(place);
    }
  };
  for (const place of leading.toReversed()) {
    add(place);
  }
  for (const person of model.persons) {
    add(person.id);
  }
  return ids;
};

/** Which block somebody stands in. */
const blockOf = (model: GraphModel): ReadonlyMap<string, Block> =>
  new Map(
    blocksOf(model).flatMap((block) =>
      block.ids.map((id) => [id, block] as const)
    )
  );

/** The blocks where the first of their members would stand. */
const rowNodes = (model: GraphModel, base: number): ElkNode[] => {
  const ranks = new Map(
    [...model.persons, ...(model.slots ?? EMPTY)].map(({ id, rank }) => [
      id,
      rank,
    ])
  );
  const home = blockOf(model);
  const inOrder = [
    ...new Set(inRowOrder(model).flatMap((id) => home.get(id) ?? [])),
  ];
  for (const { person, place } of asidesOf(model)) {
    const from = inOrder.findIndex(({ id }) => id === place);
    const [moved] = from === -1 ? [] : inOrder.splice(from, 1);
    const at = inOrder.findIndex(({ ids }) => ids.includes(person));
    if (moved) {
      inOrder.splice(at + 1, 0, moved);
    }
  }
  return inOrder.map((block) =>
    blockNode(block, ((ranks.get(block.id) ?? 0) - base) * 2)
  );
};

/** The union each seam and foot of a block is. */
const seamsOf = (model: GraphModel): ReadonlySet<string> =>
  new Set(blocksOf(model).flatMap(({ unions }) => unions));

/**
 * The model as ELK JSON. Every generation is one partition (persons on even
 * rows, the unions that are no seam on the odd row below), all edges run port
 * to port from a south side to a north side. A line within a block is not
 * ELK's to draw.
 */
export const toElkGraph = (model: GraphModel): ElkNode => {
  const base = lowestRank(model);
  const seams = seamsOf(model);
  const homes = blockOf(model);
  const aside = new Set(asidesOf(model).map(({ union }) => union));
  const loose = new Set(
    model.unions
      .map(({ id }) => id)
      .filter((id) => !(seams.has(id) || aside.has(id)))
  );
  const unions = new Set(model.unions.map(({ id }) => id));
  const sourcesOf = new Map<string, string[]>();
  const edges: ElkExtendedEdge[] = [];
  for (const { id, source, target } of model.edges) {
    if (aside.has(target)) {
      continue;
    }
    const isSeam = unions.has(target) && !loose.has(target);
    if (loose.has(target)) {
      sourcesOf.set(target, [...(sourcesOf.get(target) ?? EMPTY), source]);
    }
    if (!isSeam) {
      edges.push({
        id,
        sources: [southPort(source)],
        targets: [
          loose.has(target)
            ? partnerPort(target, source)
            : northPort(homes.get(target)?.id ?? target),
        ],
      });
    }
  }
  return {
    children: [
      ...rowNodes(model, base),
      ...model.unions
        .filter(({ id }) => loose.has(id))
        .map((union) =>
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

const routeOf = (edge: ElkExtendedEdge | undefined): Point[] =>
  (edge?.sections ?? []).flatMap((section) =>
    [section.startPoint, ...(section.bendPoints ?? []), section.endPoint].map(
      ({ x, y }) => ({ x, y })
    )
  );

/** So far under a union a line that is led aside turns into its lane. */
const TURN = 10;

/** The route to the middle of a block, led into a lane beside it instead. */
const intoLane = (route: readonly Point[], lane: number): Point[] => {
  const [first] = route;
  const last = route.at(-1);
  if (!(first && last)) {
    return [];
  }
  const track = route.length > 2 ? route.at(-2) : undefined;
  const y = track?.y ?? first.y + TURN;
  const start = track ? route.slice(0, -2) : [first, { x: first.x, y }];
  return [...start, { x: lane, y }, { x: lane, y: last.y }];
};

/** Where a line into a block begins, for the side it comes from. */
const comesFrom = (route: readonly Point[]): number | undefined => route[0]?.x;

/**
 * Reads positions and edge routes back from a laid-out ELK graph: the blocks
 * taken apart into their members, each line led on through the block's margin
 * to the member it belongs to.
 */
export const fromElkGraph = (
  graph: ElkNode,
  model: GraphModel
): GraphLayout => {
  const corners = new Map(
    (graph.children ?? []).map((child) => [
      child.id,
      {
        height: child.height ?? 0,
        width: child.width ?? 0,
        x: child.x ?? 0,
        y: child.y ?? 0,
      },
    ])
  );
  const nodes = new Map<string, GraphLayout["nodes"][number]>();
  const home = new Map<string, { block: Block; corner: Point }>();
  for (const block of blocksOf(model)) {
    const corner = corners.get(block.id);
    if (corner) {
      for (const node of block.nodes) {
        nodes.set(node.id, {
          ...node,
          x: node.x + corner.x,
          y: node.y + corner.y,
        });
        home.set(node.id, { block, corner });
      }
    }
  }
  for (const { id } of model.unions) {
    const corner = corners.get(id);
    if (corner && !nodes.has(id)) {
      nodes.set(id, { ...corner, id });
    }
  }
  // A further partner would stand beside the person, on the same height.
  for (const { person, place, union } of asidesOf(model)) {
    const from = nodes.get(person);
    const to = nodes.get(place);
    if (from && to) {
      const { height, width } = SIZES.joint;
      nodes.set(union, {
        height,
        id: union,
        width,
        x: (from.x + from.width + to.x - width) / 2,
        y: to.y + (to.height - height) / 2,
      });
    }
  }
  const beside = new Set(asidesOf(model).map(({ union }) => union));
  const wayAt = (id: string, side: "entries" | "exits"): Point[] => {
    const at = home.get(id);
    return (at?.block[side].get(id)?.way ?? []).map(({ x, y }) => ({
      x: x + (at?.corner.x ?? 0),
      y: y + (at?.corner.y ?? 0),
    }));
  };
  const routes = new Map((graph.edges ?? []).map((edge) => [edge.id, edge]));
  /** Where the line to the first in each block begins. */
  const startOf = new Map(
    model.edges.flatMap(({ id, target }) => {
      const x = comesFrom(routeOf(routes.get(id)));
      return x === undefined ? [] : [[target, x] as const];
    })
  );
  /** A line on its last stretch, into the block of whom it leads to. */
  const ledInto = (target: string, route: Point[]): Point[] => {
    const way = wayAt(target, "entries");
    const at = home.get(target);
    const gate = at?.block.entries.get(target);
    if (!at || gate?.lane === undefined) {
      return [...route, ...way];
    }
    const { block, corner } = at;
    const middle = corner.x + gate.x;
    const top = startOf.get(block.id) ?? middle;
    // Parents further left than those of the partner on top: the lane is on
    // that side too, or the two lines would cross.
    const isLeft =
      (block.nodes[0]?.x ?? 0) === 0 && (comesFrom(route) ?? middle) < top;
    const side = (x: number): number => (isLeft ? 2 * middle - x : x);
    return [
      ...intoLane(route, side(corner.x + gate.lane)),
      ...way.map(({ x, y }) => ({ x: side(x), y })),
    ];
  };
  const edges = model.edges.map(({ id, source, target }): LayoutEdge => {
    const from = nodes.get(source);
    const to = nodes.get(target);
    const block = home.get(target)?.block;
    if (from && to && beside.has(target)) {
      const y = to.y + to.height / 2;
      const isBefore = from.x < to.x;
      return {
        id,
        points: [
          { x: isBefore ? from.x + from.width : from.x, y },
          { x: to.x + to.width / 2, y },
        ],
      };
    }
    if (from && to && block && block === home.get(source)?.block) {
      const isBelow = from.y > to.y;
      const x = from.x + from.width / 2;
      return {
        id,
        points: [
          { x, y: isBelow ? from.y : from.y + from.height },
          // To its middle: from afar the union is only a joint.
          { x, y: to.y + to.height / 2 },
        ],
      };
    }
    return {
      id,
      points: tidy([
        ...wayAt(source, "exits").toReversed(),
        ...ledInto(target, routeOf(routes.get(id))),
      ]),
    };
  });
  return {
    edges,
    height: graph.height ?? 0,
    nodes: [...nodes.values()],
    width: graph.width ?? 0,
  };
};

/** A picture that opens whole has its room around it from the canvas. */
const NO_ROOM = "[top=2,left=2,bottom=2,right=2]";

const partId = (index: number): string => `part:${index}`;

/**
 * Trees that are not joined, side by side as it suits the frame: the first,
 * the largest, beside the others in rows or above them.
 */
export const toElkPack = (
  models: readonly GraphModel[],
  /** How much wider than high the frame is. */
  shape: number
): ElkNode => ({
  children: models.map((model, index) => ({
    ...toElkGraph(model),
    id: partId(index),
    layoutOptions: { ...ELK_ROOT_OPTIONS, "elk.padding": NO_ROOM },
  })),
  id: ROOT_ID,
  layoutOptions: {
    "elk.algorithm": "rectpacking",
    "elk.aspectRatio": String(shape),
    "elk.padding": NO_ROOM,
    "elk.spacing.nodeNode": "40",
  },
});

/** All of them as one layout again. */
export const fromElkPack = (
  graph: ElkNode,
  models: readonly GraphModel[]
): GraphLayout => {
  const parts = models.flatMap((model, index) => {
    const part = graph.children?.find(({ id }) => id === partId(index));
    if (!part) {
      return [];
    }
    const { edges, nodes } = fromElkGraph(part, model);
    const moved = <T extends Point>(at: T): T => ({
      ...at,
      x: at.x + (part.x ?? 0),
      y: at.y + (part.y ?? 0),
    });
    return {
      edges: edges.map(({ id, points }) => ({ id, points: points.map(moved) })),
      nodes: nodes.map(moved),
    };
  });
  return {
    edges: parts.flatMap(({ edges }) => edges),
    height: graph.height ?? 0,
    nodes: parts.flatMap(({ nodes }) => nodes),
    width: graph.width ?? 0,
  };
};
