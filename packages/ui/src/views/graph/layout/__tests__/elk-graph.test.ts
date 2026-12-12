import { describe, expect, test } from "bun:test";

import type { ElkNode } from "elkjs/lib/elk-api";

import type { GraphModel } from "../../model/types";
import {
  ELK_ROOT_OPTIONS,
  fromElkGraph,
  northPort,
  partnerPort,
  southPort,
  toElkGraph,
} from "../elk-graph";
import { SIZES } from "../types";

const person = (id: string, rank: number, isFocus = false) => ({
  childrenOpened: false,
  hasHiddenParents: false,
  hiddenChildren: 0,
  hiddenPartners: 0,
  hiddenParents: 0,
  id: `p:${id}`,
  isFocus,
  lifespan: "",
  name: id,
  parentsOpened: false,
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
      source: "p:dad",
      target: "u:f",
    },
    {
      id: "e:f:p:mum",
      kind: "partner",
      source: "p:mum",
      target: "u:f",
    },
    {
      appliesToPersonId: null,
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
      childrenOpened: false,
      familyId: "f",
      hiddenChildren: 0,
      id: "u:f",
      marriageYear: 1900,
      partnerIds: ["p:dad", "p:mum"],
      rank: -1,
      type: "marriage",
    },
  ],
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
    expect(graph.children?.[0]).toMatchObject(SIZES.person);
    expect(graph.children?.[3]).toMatchObject(SIZES.union);
  });

  test("puts every generation and its unions into their own partitions", () => {
    expect(partitionOf(graph, "p:dad")).toBe("0");
    expect(partitionOf(graph, "p:mum")).toBe("0");
    expect(partitionOf(graph, "u:f")).toBe("1");
    expect(partitionOf(graph, "p:kid")).toBe("2");
  });

  test("gives every node a north and a south port and wires edges to them", () => {
    for (const child of graph.children ?? []) {
      const ports = child.ports?.map((port) => [
        port.id,
        port.layoutOptions?.["elk.port.side"],
      ]);
      if (child.id.startsWith("u:")) {
        expect(child.layoutOptions?.["elk.portConstraints"]).toBe("FIXED_POS");
        expect(ports).toEqual([
          [partnerPort(child.id, "p:dad"), "NORTH"],
          [partnerPort(child.id, "p:mum"), "NORTH"],
          [southPort(child.id), "SOUTH"],
        ]);
        // All of a union's ports sit at the middle of its edge.
        for (const port of child.ports ?? []) {
          expect(port.x).toBe((SIZES.union.width - 1) / 2);
        }
      } else {
        expect(child.layoutOptions?.["elk.portConstraints"]).toBe("FIXED_SIDE");
        expect(ports).toEqual([
          [northPort(child.id), "NORTH"],
          [southPort(child.id), "SOUTH"],
        ]);
      }
    }
    expect(graph.edges).toEqual([
      { id: "e:f:p:dad", sources: ["p:dad:s"], targets: ["u:f:n:p:dad"] },
      { id: "e:f:p:mum", sources: ["p:mum:s"], targets: ["u:f:n:p:mum"] },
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

describe("fromElkGraph", () => {
  const layout = fromElkGraph(LAID_OUT);

  test("reads positions, sizes and edge routes", () => {
    expect(layout.width).toBe(452);
    expect(layout.height).toBe(320);
    expect(layout.nodes[3]).toEqual({
      height: 44,
      id: "u:f",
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
});
