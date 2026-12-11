import { describe, expect, test } from "bun:test";

import { mixRoute } from "../../../tree/glide";
import { alignRoutes, leavingIds, partsOf, planMotion } from "../motion";
import type { Scene } from "../motion";
import { routePath } from "../path";
import type { GraphNode, RoutedEdge } from "../scene";
import type { Point } from "../types";

const node = (id: string, x: number, y: number): GraphNode => ({
  box: { height: 44, id, width: 44, x, y },
  id,
  kind: "union",
  union: {
    childIds: [],
    childrenOpened: false,
    familyId: id,
    hiddenChildren: 0,
    id,
    marriageYear: null,
    partnerIds: [],
    rank: 0,
    type: "marriage",
  },
});

const edge = (id: string, points: Point[]): RoutedEdge => ({
  d: routePath(points),
  id,
  pending: false,
  points,
  relation: null,
});

const STRAIGHT = [
  { x: 100, y: 60 },
  { x: 100, y: 120 },
];
const STEPPED = [
  { x: 100, y: 60 },
  { x: 100, y: 80 },
  { x: 300, y: 80 },
  { x: 300, y: 120 },
];
const NO_OFFSET = { x: 0, y: 0 };

describe("alignRoutes", () => {
  test("routes of the same shape are taken as they are", () => {
    expect(alignRoutes(STEPPED, STEPPED)).toEqual({
      from: STEPPED,
      to: STEPPED,
    });
  });

  test("a straight route grows its step at the height the other has it", () => {
    const aligned = alignRoutes(STRAIGHT, STEPPED);
    expect(aligned?.from).toEqual([
      { x: 100, y: 60 },
      { x: 100, y: 80 },
      { x: 100, y: 80 },
      { x: 100, y: 120 },
    ]);
    expect(alignRoutes(STEPPED, STRAIGHT)?.to).toHaveLength(STEPPED.length);
  });

  test("routes that differ more cannot glide", () => {
    const long = [...STEPPED, { x: 400, y: 120 }, { x: 400, y: 200 }];
    expect(alignRoutes(STRAIGHT, long)).toBeNull();
  });
});

describe("planMotion", () => {
  const before: Scene = {
    edges: [edge("e:1", STRAIGHT)],
    nodes: [node("p:a", 0, 0), node("p:b", 300, 0)],
  };

  test("moves what changed place, lets new things enter, leaves the rest", () => {
    const after: Scene = {
      edges: [edge("e:1", STEPPED), edge("e:2", STRAIGHT)],
      nodes: [node("p:a", 0, 0), node("p:b", 500, 0), node("p:c", 0, 200)],
    };
    const motion = planMotion(before, after, NO_OFFSET);
    expect([...motion.nodes.keys()]).toEqual(["p:b"]);
    expect(motion.nodes.get("p:b")).toEqual({
      from: { x: 300, y: 0 },
      to: { x: 500, y: 0 },
    });
    expect([...motion.edges.keys()]).toEqual(["e:1"]);
    expect([...motion.entering].toSorted()).toEqual(["e:2", "p:c"]);
  });

  test("a layout that only moved as a whole is still once the view is held", () => {
    const shifted: Scene = {
      edges: [
        edge(
          "e:1",
          STRAIGHT.map(({ x, y }) => ({ x, y: y + 344 }))
        ),
      ],
      nodes: [node("p:a", 0, 344), node("p:b", 300, 344)],
    };
    expect(partsOf(planMotion(before, shifted, { x: 0, y: 344 }))).toBe(0);
    expect(partsOf(planMotion(before, shifted, NO_OFFSET))).toBe(3);
  });

  test("an interrupted motion goes on from where things are", () => {
    const after: Scene = { edges: [], nodes: [node("p:b", 500, 0)] };
    const motion = planMotion(before, after, NO_OFFSET, {
      edges: new Map(),
      nodes: new Map([["p:b", { x: 420, y: 10 }]]),
    });
    expect(motion.nodes.get("p:b")?.from).toEqual({ x: 420, y: 10 });
  });

  test("a line stays on its nodes all the way", () => {
    const aligned = alignRoutes(STRAIGHT, STEPPED);
    expect(aligned).not.toBeNull();
    if (aligned) {
      const half = mixRoute(aligned, 1 / 2);
      expect(half[0]).toEqual({ x: 100, y: 60 });
      expect(half.at(-1)).toEqual({ x: 200, y: 120 });
      // Still right-angled: each segment keeps x or y.
      expect(half[0]?.x).toBe(half[1]?.x);
      expect(half[1]?.y).toBe(half[2]?.y);
      expect(half[2]?.x).toBe(half[3]?.x);
    }
  });
});

describe("leavingIds", () => {
  test("names what the next layout no longer has", () => {
    expect([
      ...leavingIds([{ id: "a" }, { id: "b" }], [{ id: "b" }, { id: "c" }]),
    ]).toEqual(["a"]);
  });
});
