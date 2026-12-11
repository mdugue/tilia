import { expect, test } from "bun:test";

import { titleLines } from "../art";
import { GUESSED_METRICS, measureWith } from "../metrics";

const measure = measureWith(GUESSED_METRICS);

test("a short title stays one large line", () => {
  expect(titleLines("Familie Wolf", 300, measure)).toEqual({
    fontSize: 11,
    lines: ["Familie Wolf"],
  });
});

test("a long title on a narrow poster shrinks, then breaks in the middle", () => {
  const title =
    "Nachkommen von Johann Gottlieb Lindner und Maria Rosina Richter";
  const { lines, fontSize } = titleLines(title, 120, measure);
  expect(lines).toHaveLength(2);
  expect(lines.join(" ")).toBe(title);
  const widest = Math.max(...lines.map((line) => measure(line)));
  expect(widest * fontSize).toBeLessThanOrEqual(120 * 0.92 + 0.01);
});
