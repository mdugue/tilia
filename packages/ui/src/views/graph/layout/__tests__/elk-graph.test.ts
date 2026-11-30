import { describe, expect, test } from "bun:test";

import type { ElkNode } from "elkjs/lib/elk-api";

import type { GraphModel } from "../../model/types";
import {
  ELK_ROOT_OPTIONS,
  fromElkGraph,
  northPort,
  southPort,
  toElkGraph,
} from "../elk-graph";
import { DASH_PATTERNS, toFlowElements } from "../flow";
import type { FlowLabels } from "../flow";
import { DEFAULT_SIZES } from "../types";

const person = (id: string, rank: number, isFocus = false) => ({
  childrenExpanded: false,
  hasHiddenChildren: false,
  hasHiddenParents: false,
  id: `p:${id}`,
  isFocus,
  lifespan: "",
  name: id,
  parentsExpanded: false,
  personId: id,
  rank,
  sex: "U" as const,
});

/** Father + mother (rank −1), their union, one adopted child (rank 0). */
const MODEL: GraphModel = {
  edges: [
    {
      id: "e:f:p:dad",
      kind: "partner",
      slot: 1,
      source: "p:dad",
      target: "u:f",
    },
    {
      id: "e:f:p:mum",
      kind: "partner",
      slot: 2,
      source: "p:mum",
      target: "u:f",
    },
    {
      appliesToPersonId: null,
      biological: false,
      id: "e:f:c:kid",
      kind: "child",
      relation: "adopted",
      source: "u:f",
      target: "p:kid",
    },
  ],
  persons: [person("dad", -1), person("mum", -1), person("kid", 0, true)],
  unions: [
    {
      childIds: ["p:kid"],
      familyId: "f",
      id: "u:f",
      marriageYear: 1900,
      partnerIds: ["p:dad", "p:mum"],
      rank: -1,
      type: "marriage",
    },
  ],
};

const LABELS: FlowLabels = {
  person: (entry) => `person ${entry.name}`,
  union: (entry) => `union ${entry.familyId}`,
};

const partitionOf = (graph: ElkNode, id: string): string | undefined =>
  graph.children?.find((child) => child.id === id)?.layoutOptions?.[
    "elk.partitioning.partition"
  ];

describe("toElkGraph", () => {
  const graph = toElkGraph(MODEL);

  test("uses the layered algorithm, top to bottom, with partitions", () => {
    expect(graph.layoutOptions).toBe(ELK_ROOT_OPTIONS);
    expect(graph.layoutOptions?.["elk.algorithm"]).toBe("layered");
    expect(graph.layoutOptions?.["elk.direction"]).toBe("DOWN");
    expect(graph.layoutOptions?.["elk.edgeRouting"]).toBe("ORTHOGONAL");
    expect(graph.layoutOptions?.["elk.partitioning.activate"]).toBe("true");
  });

  test("keeps the model's ids and order and sizes the nodes", () => {
    expect(graph.children?.map((child) => child.id)).toEqual([
      "p:dad",
      "p:mum",
      "p:kid",
      "u:f",
    ]);
    expect(graph.children?.[0]).toMatchObject(DEFAULT_SIZES.person);
    expect(graph.children?.[3]).toMatchObject(DEFAULT_SIZES.union);
  });

  test("puts every generation and its unions into their own partitions", () => {
    expect(partitionOf(graph, "p:dad")).toBe("0");
    expect(partitionOf(graph, "p:mum")).toBe("0");
    expect(partitionOf(graph, "u:f")).toBe("1");
    expect(partitionOf(graph, "p:kid")).toBe("2");
  });

  test("gives every node a north and a south port and wires edges to them", () => {
    for (const child of graph.children ?? []) {
      expect(child.layoutOptions?.["elk.portConstraints"]).toBe("FIXED_SIDE");
      expect(
        child.ports?.map((port) => [
          port.id,
          port.layoutOptions?.["elk.port.side"],
        ])
      ).toEqual([
        [northPort(child.id), "NORTH"],
        [southPort(child.id), "SOUTH"],
      ]);
    }
    expect(graph.edges).toEqual([
      { id: "e:f:p:dad", sources: ["p:dad:s"], targets: ["u:f:n"] },
      { id: "e:f:p:mum", sources: ["p:mum:s"], targets: ["u:f:n"] },
      { id: "e:f:c:kid", sources: ["u:f:s"], targets: ["p:kid:n"] },
    ]);
  });
});

/** What ELK would send back for `MODEL` (hand-made). */
const LAID_OUT: ElkNode = {
  children: [
    { height: 60, id: "p:dad", width: 188, x: 24, y: 24 },
    { height: 60, id: "p:mum", width: 188, x: 240, y: 24 },
    { height: 60, id: "p:kid", width: 188, x: 132, y: 236 },
    { height: 44, id: "u:f", width: 44, x: 204, y: 116 },
  ],
  edges: [
    {
      id: "e:f:p:dad",
      sections: [
        {
          bendPoints: [
            { x: 118, y: 100 },
            { x: 226, y: 100 },
          ],
          endPoint: { x: 226, y: 116 },
          id: "s1",
          startPoint: { x: 118, y: 84 },
        },
      ],
      sources: ["p:dad:s"],
      targets: ["u:f:n"],
    },
    {
      id: "e:f:c:kid",
      sections: [
        {
          endPoint: { x: 226, y: 236 },
          id: "s2",
          startPoint: { x: 226, y: 160 },
        },
      ],
      sources: ["u:f:s"],
      targets: ["p:kid:n"],
    },
  ],
  height: 320,
  id: "root",
  width: 452,
};

describe("fromElkGraph and toFlowElements", () => {
  const layout = fromElkGraph(LAID_OUT);
  const flow = toFlowElements(MODEL, layout, LABELS);
  const edge = (id: string) => flow.edges.find((entry) => entry.id === id);

  test("reads positions, sizes and edge routes", () => {
    expect(layout.width).toBe(452);
    expect(layout.height).toBe(320);
    expect(layout.nodes[3]).toEqual({
      height: 44,
      id: "u:f",
      kind: "union",
      width: 44,
      x: 204,
      y: 116,
    });
    expect(layout.edges[0]?.points).toEqual([
      { x: 118, y: 84 },
      { x: 118, y: 100 },
      { x: 226, y: 100 },
      { x: 226, y: 116 },
    ]);
  });

  test("creates fixed, undraggable React Flow nodes at the ELK positions", () => {
    expect(flow.nodes.map((node) => [node.id, node.type])).toEqual([
      ["p:dad", "person"],
      ["p:mum", "person"],
      ["p:kid", "person"],
      ["u:f", "union"],
    ]);
    const kid = flow.nodes.find((node) => node.id === "p:kid");
    expect(kid).toMatchObject({
      ariaLabel: "person kid",
      draggable: false,
      height: 60,
      position: { x: 132, y: 236 },
      width: 188,
    });
    expect(flow.nodes.at(-1)?.ariaLabel).toBe("union f");
  });

  test("draws non-biological child edges dashed and the others solid", () => {
    expect(edge("e:f:c:kid")?.style).toEqual({
      strokeDasharray: DASH_PATTERNS.adopted,
    });
    expect(edge("e:f:c:kid")?.data?.child?.relation).toBe("adopted");
    expect(edge("e:f:p:dad")?.style).toBeUndefined();
    expect(edge("e:f:p:dad")?.data?.child).toBeNull();
    expect(edge("e:f:p:dad")?.data?.points).toHaveLength(4);
    // No route from ELK: the edge still exists and falls back to a line.
    expect(edge("e:f:p:mum")?.data?.points).toEqual([]);
    expect(DASH_PATTERNS.biological).toBeUndefined();
  });

  test("drops edges whose endpoints were not laid out", () => {
    const partial = toFlowElements(
      MODEL,
      { ...layout, nodes: layout.nodes.filter((node) => node.id !== "p:mum") },
      LABELS
    );
    expect(partial.nodes).toHaveLength(3);
    expect(partial.edges.map((entry) => entry.id)).toEqual([
      "e:f:p:dad",
      "e:f:c:kid",
    ]);
  });
});
