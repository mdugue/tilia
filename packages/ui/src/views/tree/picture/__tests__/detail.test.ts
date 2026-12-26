import { describe, expect, test } from "bun:test";

import type { CanvasView } from "../../../../components/canvas/canvas";
import { detailOf, NOTHING_NEAR, nearIn } from "../detail";
import { person } from "./pictures";

const near = person("near", 0, 0);
const small = person("small", 100, 0, { scale: 0.5 });
const away = person("away", 90_000, 0, { scale: 0.5 });
const parts = [near, small, away];

const viewAt = (zoom: number, left = -400): CanvasView => ({
  bottom: 300 / zoom,
  left: left / zoom,
  right: (left + 800) / zoom,
  top: -300 / zoom,
  zoom,
});

describe("how much of a person there is to see", () => {
  test("goes by the width of their box on screen, not by the tree", () => {
    const seen = nearIn(viewAt(1), parts, NOTHING_NEAR);
    expect(detailOf(near, seen)).toBe("whole");
    const alike = nearIn(viewAt(0.5), [near], NOTHING_NEAR);
    expect(detailOf(small, seen)).toBe(detailOf(near, alike));
    expect(detailOf(near, nearIn(viewAt(0.1), parts, seen))).toBe("field");
  });

  test("the small ones are filled only where they are in view", () => {
    const seen = nearIn(viewAt(2), parts, NOTHING_NEAR);
    expect(detailOf(small, seen)).toBe("whole");
    expect(detailOf(away, seen)).toBe("field");
  });

  test("a small move of the hand draws nothing anew", () => {
    const seen = nearIn(viewAt(1), parts, NOTHING_NEAR);
    expect(nearIn(viewAt(1, -390), parts, seen)).toBe(seen);
  });
});
