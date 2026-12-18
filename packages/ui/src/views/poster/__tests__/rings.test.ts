import { describe, expect, test } from "bun:test";

import { roundedSectorPath } from "../rings";

const DEGREE = Math.PI / 180;
const ARC = /A(?<radius>[\d.]+),[\d.]+ 0 (?<large>[01]) /gu;

/** The large-arc flag of each ring arc (not the small corner arcs) in a path. */
const ringArcs = (path: string): Record<string, string> => {
  const flags: Record<string, string> = {};
  for (const match of path.matchAll(ARC)) {
    const radius = Number(match.groups?.radius);
    if (radius > 5) {
      flags[String(radius)] = match.groups?.large ?? "";
    }
  }
  return flags;
};

describe("roundedSectorPath", () => {
  test("a field just over half the circle takes the short way on its inner arc", () => {
    const path = roundedSectorPath(
      { cx: 0, cy: 0, from: 0, inner: 20, outer: 60, to: 185 * DEGREE },
      1.4
    );
    expect(ringArcs(path)).toEqual({ "20": "0", "60": "1" });
  });
});
