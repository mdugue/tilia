import { beforeAll, describe, expect, test } from "bun:test";

import ELK from "elkjs/lib/elk.bundled.js";

import {
  generatedTree,
  idByName,
  loadDemo,
  syntheticSnapshot,
} from "../../model/__tests__/fixtures";
import { buildGraphModel } from "../../model/build";
import type { GraphModel } from "../../model/types";
import { fromElkGraph, toElkGraph } from "../elk-graph";
import type { GraphLayout, LayoutNode } from "../types";

/**
 * Runs the real ELK engine in-process (the app only ever runs it inside the
 * worker) to prove that the options are accepted and give the intended rows.
 */
const elk = new ELK();

const run = async (model: GraphModel): Promise<GraphLayout> =>
  fromElkGraph(await elk.layout(toElkGraph(model)));

const overlaps = (a: LayoutNode, b: LayoutNode): boolean =>
  a.x < b.x + b.width &&
  b.x < a.x + a.width &&
  a.y < b.y + b.height &&
  b.y < a.y + a.height;

interface Run {
  /** The person or union the line starts at. */
  source: string;
  y: number;
  from: number;
  to: number;
}

/** The horizontal stretches of every line, with where the line starts. */
const horizontalRuns = (model: GraphModel, layout: GraphLayout): Run[] => {
  const sources = new Map(model.edges.map((edge) => [edge.id, edge.source]));
  const runs: Run[] = [];
  for (const edge of layout.edges) {
    for (const [index, point] of edge.points.entries()) {
      const next = edge.points[index + 1];
      if (next && point.y === next.y && point.x !== next.x) {
        runs.push({
          from: Math.min(point.x, next.x),
          source: sources.get(edge.id) ?? edge.id,
          to: Math.max(point.x, next.x),
          y: point.y,
        });
      }
    }
  }
  return runs;
};

/**
 * Pairs of lines from different persons that run on top of each other for
 * a stretch: there nobody can tell which line goes where. Lines from one
 * person may share their way, as the trunk of that person's unions.
 */
const sharedRuns = (model: GraphModel, layout: GraphLayout): string[] => {
  const runs = horizontalRuns(model, layout);
  const shared: string[] = [];
  for (const [index, a] of runs.entries()) {
    for (const b of runs.slice(index + 1)) {
      const apart = a.source === b.source || a.y !== b.y;
      if (!apart && Math.min(a.to, b.to) > Math.max(a.from, b.from)) {
        shared.push(`${a.source} / ${b.source} at y ${a.y}`);
      }
    }
  }
  return shared;
};

describe("ELK layout of a woman married three times", () => {
  // Katharina's first two husbands each gave her a son; her third husband
  // has a son of his own and the first husband of the second one a daughter.
  const snapshot = syntheticSnapshot(
    [
      "johann",
      "maria",
      "anna",
      "georg",
      "kath",
      "emil",
      "paul",
      "wilhelm",
      "otto",
    ],
    [
      { children: ["anna"], id: "jm", partners: ["johann", "maria"] },
      { children: ["paul"], id: "jk", partners: ["johann", "kath"] },
      { children: ["emil"], id: "gk", partners: ["georg", "kath"] },
      { children: [], id: "wk", partners: ["wilhelm", "kath"] },
      { children: ["otto"], id: "w", partners: ["wilhelm"] },
    ]
  );

  test.each([
    ["her own tree", "kath", false],
    ["her own tree with every union", "kath", true],
    ["the tree of her last husband", "wilhelm", true],
    ["the tree of her second husband", "johann", true],
  ])(
    "draws no partner's line over another's in %s",
    async (_, focusId, includePartners) => {
      const model = buildGraphModel(snapshot, {
        down: 2,
        focusId,
        includePartners,
        includeSiblings: true,
        up: 3,
      });
      expect(model.unions.length).toBeGreaterThan(1);
      expect(sharedRuns(model, await run(model))).toEqual([]);
    }
  );
});

describe("ELK layout of the demo tree", () => {
  let model: GraphModel;
  let layout: GraphLayout;
  let boxes: Map<string, LayoutNode>;
  const x = (id: string): number => boxes.get(id)?.x ?? Number.NaN;

  beforeAll(async () => {
    const demo = await loadDemo();
    model = buildGraphModel(demo, {
      down: 2,
      focusId: idByName(demo, "August Wilhelm Lindner"),
      includePartners: true,
      includeSiblings: true,
      up: 3,
    });
    layout = await run(model);
    boxes = new Map(layout.nodes.map((node) => [node.id, node]));
  });

  test("lays out every node and routes every edge", () => {
    expect(layout.nodes).toHaveLength(
      model.persons.length + model.unions.length
    );
    expect(layout.edges).toHaveLength(model.edges.length);
    for (const edge of layout.edges) {
      expect(edge.points.length).toBeGreaterThanOrEqual(2);
    }
  });

  test("puts each generation on one row, unions on the row below", () => {
    const personRows = new Map<number, Set<number>>();
    for (const person of model.persons) {
      const rows = personRows.get(person.rank) ?? new Set();
      rows.add(boxes.get(person.id)?.y ?? Number.NaN);
      personRows.set(person.rank, rows);
    }
    const ranks = [...personRows.keys()].toSorted((a, b) => a - b);
    expect(ranks.length).toBeGreaterThan(4);
    const rowY = ranks.map((rank) => {
      const rows = [...(personRows.get(rank) ?? [])];
      expect(rows).toHaveLength(1);
      const [y] = rows;
      return y ?? Number.NaN;
    });
    expect(rowY).toEqual(rowY.toSorted((a, b) => a - b));
    expect(new Set(rowY).size).toBe(rowY.length);
    for (const union of model.unions) {
      const y = boxes.get(union.id)?.y ?? Number.NaN;
      const above = rowY[ranks.indexOf(union.rank)] ?? Number.NaN;
      const below = rowY[ranks.indexOf(union.rank + 1)];
      expect(y).toBeGreaterThan(above);
      if (below !== undefined) {
        expect(y).toBeLessThan(below);
      }
    }
  });

  test("keeps siblings in family order, partners adjacent, nothing overlapping", () => {
    for (const union of model.unions) {
      const xs = union.childIds.map(x);
      expect(xs).toEqual(xs.toSorted((a, b) => a - b));
    }
    // A person with two unions stands between the two partners.
    const row = model.persons
      .filter((person) => person.rank === 1)
      .toSorted((a, b) => x(a.id) - x(b.id))
      .map((person) => person.name);
    expect(row.slice(0, 3)).toEqual([
      "Louise Bertha Franke",
      "Carl August Lindner",
      "Clara Therese Neumann",
    ]);
    for (const [index, a] of layout.nodes.entries()) {
      for (const b of layout.nodes.slice(index + 1)) {
        expect(overlaps(a, b)).toBe(false);
      }
    }
  });

  test("draws no line over another person's line", () => {
    expect(sharedRuns(model, layout)).toEqual([]);
  });

  test("routes edges orthogonally from a south port to a north port", () => {
    for (const edge of layout.edges) {
      for (const [index, point] of edge.points.entries()) {
        const next = edge.points[index + 1];
        if (next) {
          expect(point.x === next.x || point.y === next.y).toBe(true);
        }
      }
      const [first] = edge.points;
      const last = edge.points.at(-1);
      expect(last?.y ?? 0).toBeGreaterThan(first?.y ?? 0);
    }
  });
});

describe("ELK layout performance", () => {
  test("lays out a ~500-node subgraph", async () => {
    const { snapshot, middleId } = generatedTree(20, 500);
    const model = buildGraphModel(snapshot, {
      down: 1,
      focusId: middleId,
      includeSiblings: true,
      up: 7,
    });
    const nodes = model.persons.length + model.unions.length;
    expect(nodes).toBeGreaterThan(400);
    const startedAt = performance.now();
    const layout = await run(model);
    const elapsed = performance.now() - startedAt;
    console.info(
      `ELK: ${nodes} nodes, ${model.edges.length} edges in ${elapsed.toFixed(0)} ms`
    );
    expect(layout.nodes).toHaveLength(nodes);
  }, 30_000);
});
