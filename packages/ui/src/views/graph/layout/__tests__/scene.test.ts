import { describe, expect, test } from "bun:test";

import type { GraphModel, GraphPerson } from "../../model/types";
import { DASH_PATTERNS, placedNodes, routedEdges } from "../scene";
import type { GraphLayout } from "../types";

const person = (id: string, rank: number): GraphPerson => ({
  childrenOpened: false,
  hasHiddenParents: false,
  hiddenChildren: 0,
  hiddenPartners: 0,
  hiddenParents: 0,
  id: `p:${id}`,
  isFocus: rank === 0,
  lifespan: "",
  name: id,
  parentsOpened: false,
  personId: id,
  rank,
  sex: "U",
});

/** Father + mother, their union, one adopted child. */
const MODEL: GraphModel = {
  edges: [
    { id: "dad", kind: "partner", source: "p:dad", target: "u:f" },
    { id: "mum", kind: "partner", source: "p:mum", target: "u:f" },
    {
      appliesToPersonId: null,
      id: "kid",
      kind: "child",
      relation: "adopted",
      source: "u:f",
      target: "p:kid",
    },
  ],
  persons: [person("dad", -1), person("mum", -1), person("kid", 0)],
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

const box = (id: string, x: number, y: number, union = false) => ({
  height: union ? 44 : 60,
  id,
  width: union ? 44 : 188,
  x,
  y,
});

/** The mother's edge has no route, as if ELK had sent none. */
const LAYOUT: GraphLayout = {
  edges: [
    {
      id: "dad",
      points: [
        { x: 118, y: 84 },
        { x: 118, y: 100 },
        { x: 226, y: 100 },
        { x: 226, y: 116 },
      ],
    },
    {
      id: "kid",
      points: [
        { x: 226, y: 160 },
        { x: 226, y: 236 },
      ],
    },
  ],
  height: 320,
  nodes: [
    box("p:dad", 24, 24),
    box("p:mum", 240, 24),
    box("p:kid", 132, 236),
    box("u:f", 204, 116, true),
  ],
  width: 452,
};

describe("graph scene", () => {
  test("pairs persons and unions with their boxes, persons first", () => {
    const nodes = placedNodes(MODEL, LAYOUT);
    expect(nodes.map((node) => [node.id, node.kind])).toEqual([
      ["p:dad", "person"],
      ["p:mum", "person"],
      ["p:kid", "person"],
      ["u:f", "union"],
    ]);
    expect(nodes[2]?.box).toMatchObject({ x: 132, y: 236 });
  });

  test("leaves out what the layout did not place", () => {
    const partial = {
      ...LAYOUT,
      nodes: LAYOUT.nodes.filter((node) => node.id !== "p:mum"),
    };
    expect(placedNodes(MODEL, partial)).toHaveLength(3);
    expect(routedEdges(MODEL, partial).map(({ edge }) => edge.id)).toEqual([
      "dad",
      "kid",
    ]);
  });

  test("keeps the routes and marks non-biological child links", () => {
    const edges = new Map(
      routedEdges(MODEL, LAYOUT).map((routed) => [routed.edge.id, routed])
    );
    expect(edges.get("dad")?.points[0]).toEqual({ x: 118, y: 84 });
    expect(edges.get("dad")?.relation).toBeNull();
    expect(edges.get("kid")?.points).toEqual([
      { x: 226, y: 160 },
      { x: 226, y: 236 },
    ]);
    expect(edges.get("kid")?.relation?.relation).toBe("adopted");
    expect(DASH_PATTERNS.adopted).toBeDefined();
    expect(DASH_PATTERNS.biological).toBeUndefined();
  });

  test("falls back to a straight line when an edge has no route", () => {
    const mum = routedEdges(MODEL, LAYOUT).find(
      ({ edge }) => edge.id === "mum"
    );
    expect(mum?.points).toEqual([
      { x: 334, y: 84 },
      { x: 226, y: 116 },
    ]);
  });
});
