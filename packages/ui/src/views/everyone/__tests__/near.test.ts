import { describe, expect, test } from "bun:test";

import type { CanvasView } from "../../../components/canvas/canvas";
import { boxDetailAt, OPENING, PERSON_BOX } from "../../family/person-size";
import { chosenZoom, seenDetail, seenIn } from "../near";

const CROWD = { person: { next: 8, width: 20 } };

const viewAt = (left: number, zoom: number): CanvasView => ({
  bottom: 100,
  left,
  right: left + 200,
  top: 0,
  zoom,
});

describe("how much of a person there is to see", () => {
  test("going nearer turns the dot into the box of every tree", () => {
    expect([1, 4, 8].map((zoom) => seenDetail(CROWD, zoom))).toEqual([
      "field",
      "called",
      "whole",
    ]);
  });

  test("whoever is chosen is shown as large as in every other tree", () => {
    expect(seenDetail(CROWD, chosenZoom(CROWD))).toBe(
      boxDetailAt(OPENING.around * PERSON_BOX.width)
    );
  });

  test("from afar everybody is drawn, close up a part around the view", () => {
    expect(seenIn(viewAt(0, 0.1), CROWD, null).box).toBeNull();
    const { box } = seenIn(viewAt(0, 8), CROWD, null);
    expect(box?.left).toBeLessThan(0);
    expect(box?.right).toBeGreaterThan(200);
  });

  test("a small move draws nothing anew, a large one does", () => {
    const seen = seenIn(viewAt(0, 8), CROWD, null);
    expect(seenIn(viewAt(20, 8), CROWD, seen)).toBe(seen);
    expect(seenIn(viewAt(500, 8), CROWD, seen)).not.toBe(seen);
  });
});
