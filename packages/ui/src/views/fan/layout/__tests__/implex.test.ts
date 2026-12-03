import { describe, expect, test } from "bun:test";

import { ahnentafel, implexStats } from "@urahn/core";

import { idByName, loadDemo } from "../../__tests__/demo";
import { computeFanLayout } from "../fan";
import { computeImplex, summarizeImplex } from "../implex";
import { fitText } from "../text";

const GENERATIONS = 4;

/** Child of the demo's cousin marriage (both parents are grandchildren). */
const loadCousinChild = async () => {
  const { snapshot } = await loadDemo();
  const rootId = idByName(snapshot, "August Wilhelm Lindner");
  return {
    ancestorId: idByName(snapshot, "Johann Christoph Lindner"),
    rootId,
    slots: ahnentafel(snapshot, rootId, GENERATIONS),
    snapshot,
  };
};

describe("implex on the demo tree", () => {
  test("the shared grandfather fills two slots", async () => {
    const { slots, ancestorId } = await loadCousinChild();
    const positions = slots.flatMap((personId, sosa) =>
      personId === ancestorId ? [sosa] : []
    );
    expect(positions).toEqual([8, 14]);
    const marks = computeImplex(slots);
    expect(marks.get(8)).toEqual({ group: 0, occurrences: 2, primary: true });
    expect(marks.get(14)).toEqual(marks.get(8));
    expect(marks.get(9)?.group).toBe(marks.get(15)?.group);
    expect(marks.get(9)?.group).not.toBe(marks.get(8)?.group);
    expect(marks.has(4)).toBe(false);
  });

  test("fan segments carry the mark and a badge on the merge points", async () => {
    const { slots } = await loadCousinChild();
    const { segments } = computeFanLayout(slots, GENERATIONS);
    const marked = segments.filter((segment) => segment.implex !== null);
    expect(marked.map((segment) => segment.sosa)).toEqual([8, 9, 14, 15]);
    for (const segment of marked) {
      expect(segment.badge).not.toBeNull();
      const distance = Math.hypot(segment.badge?.x ?? 0, segment.badge?.y ?? 0);
      expect(distance).toBeCloseTo(segment.outerRadius, 6);
    }
  });

  test("summary matches the core statistics", async () => {
    const { slots, snapshot, rootId } = await loadCousinChild();
    const stats = implexStats(snapshot, rootId, GENERATIONS);
    const summary = summarizeImplex(slots);
    expect(summary.known).toBe(
      stats.reduce((sum, generation) => sum + generation.known, 0)
    );
    expect(summary.distinct).toBe(summary.known - 2);
    expect(summary.percent).toBeCloseTo((2 / summary.known) * 100, 9);
    expect(stats[2]).toMatchObject({ distinct: 2, known: 4, possible: 8 });
  });

  test("ancestors above a merge point repeat without being primary", () => {
    // 4 and 6 are the same person; so are their parents 8/12 and 9/13.
    const slots = [null, "r", "f", "m", "x", "a", "x", "b"];
    slots[8] = "xf";
    slots[9] = "xm";
    slots[12] = "xf";
    slots[13] = "xm";
    const marks = computeImplex(slots);
    expect(marks.get(4)?.primary).toBe(true);
    expect(marks.get(8)?.primary).toBe(false);
    expect(marks.get(13)?.occurrences).toBe(2);
    expect(summarizeImplex([null, "r"])).toEqual({
      distinct: 0,
      known: 0,
      percent: 0,
    });
  });
});

describe("fitText", () => {
  test("keeps short text and truncates long text with an ellipsis", () => {
    expect(fitText("Anna", 200, 11)).toBe("Anna");
    const cut = fitText("Johann Gottfried Lindner", 60, 11);
    expect(cut.endsWith("…")).toBe(true);
    expect(cut.length).toBeLessThan("Johann Gottfried Lindner".length);
    expect(cut.startsWith("Johann")).toBe(true);
    expect(fitText("Johann", 2, 11)).toBe("");
  });
});
