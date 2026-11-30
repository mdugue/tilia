import { describe, expect, test } from "bun:test";

import { buildGraphModel } from "../build";
import type { GraphModelOptions } from "../types";
import { generatedTree } from "./fixtures";

const GENERATIONS = 20;
const COUPLES = 500;
const RUNS = 5;

/** Best of a few runs, so a GC pause does not fail the budget. */
const fastest = (run: () => void): number => {
  let best = Number.POSITIVE_INFINITY;
  for (let index = 0; index < RUNS; index += 1) {
    const startedAt = performance.now();
    run();
    best = Math.min(best, performance.now() - startedAt);
  }
  return best;
};

describe("buildGraphModel performance", () => {
  const { snapshot, middleId } = generatedTree(GENERATIONS, COUPLES);

  test("builds the default neighbourhood of a 20,000-person tree in < 100 ms", () => {
    expect(snapshot.persons.size).toBe(GENERATIONS * COUPLES * 2);
    const options: GraphModelOptions = {
      down: 2,
      focusId: middleId,
      includePartners: true,
      includeSiblings: true,
      up: 3,
    };
    const model = buildGraphModel(snapshot, options);
    expect(model.persons.length).toBeGreaterThan(20);
    const elapsed = fastest(() => {
      buildGraphModel(snapshot, options);
    });
    expect(elapsed).toBeLessThan(100);
  });

  test("builds a 1,000+ person subgraph in < 100 ms", () => {
    const options: GraphModelOptions = {
      down: 2,
      focusId: middleId,
      includePartners: true,
      includeSiblings: true,
      up: 9,
    };
    const model = buildGraphModel(snapshot, options);
    expect(model.persons.length).toBeGreaterThan(900);
    const elapsed = fastest(() => {
      buildGraphModel(snapshot, options);
    });
    console.info(
      `graph model: ${model.persons.length} persons, ${model.unions.length} unions in ${elapsed.toFixed(1)} ms`
    );
    expect(elapsed).toBeLessThan(100);
  });
});
