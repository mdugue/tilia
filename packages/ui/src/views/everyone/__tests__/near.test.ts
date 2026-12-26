import { describe, expect, test } from "bun:test";

import type { CanvasView } from "../../../components/canvas/canvas";
import { nearnessOf, seenIn } from "../near";

const viewAt = (left: number, zoom: number): CanvasView => ({
  bottom: 100,
  left,
  right: left + 200,
  top: 0,
  zoom,
});

describe("how much of a person there is to see", () => {
  test("more room shows more, step by step", () => {
    expect([5, 20, 60, 100].map(nearnessOf)).toEqual([
      "dot",
      "face",
      "first-name",
      "name",
    ]);
  });

  test("from afar everybody is drawn, close up a part around the view", () => {
    expect(seenIn(viewAt(0, 0.1), 40, null).box).toBeNull();
    const { box } = seenIn(viewAt(0, 1), 40, null);
    expect(box?.left).toBeLessThan(0);
    expect(box?.right).toBeGreaterThan(200);
  });

  test("a small move draws nothing anew, a large one does", () => {
    const seen = seenIn(viewAt(0, 1), 40, null);
    expect(seenIn(viewAt(20, 1), 40, seen)).toBe(seen);
    expect(seenIn(viewAt(500, 1), 40, seen)).not.toBe(seen);
  });
});
