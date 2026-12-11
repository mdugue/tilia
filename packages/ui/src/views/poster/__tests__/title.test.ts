import { expect, test } from "bun:test";

import { titleLines } from "../art";

test("a short title stays one large line", () => {
  expect(titleLines("Familie Wolf", 300)).toEqual({
    fontSize: 11,
    lines: ["Familie Wolf"],
  });
});

test("a long title on a narrow poster shrinks, then breaks in the middle", () => {
  const title =
    "Nachkommen von Johann Gottlieb Lindner und Maria Rosina Richter";
  const { lines, fontSize } = titleLines(title, 120);
  expect(lines).toHaveLength(2);
  expect(lines.join(" ")).toBe(title);
  const widest = Math.max(...lines.map((line) => line.length));
  expect(widest * 0.55 * fontSize).toBeLessThanOrEqual(120 * 0.92 + 0.01);
});
