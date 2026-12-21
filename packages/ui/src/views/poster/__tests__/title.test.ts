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

test("a title breaks alike on a small and a large sheet", () => {
  const title =
    "Nachkommen von Johann Gottlieb Lindner und Maria Rosina Richter";
  const small = titleLines(title, 180, measure, 9.7);
  const large = titleLines(title, 720, measure, 38.8);
  expect(large.lines).toEqual(small.lines);
  expect(large.lines).toHaveLength(2);
  expect(large.fontSize).toBeCloseTo(small.fontSize * 4);
});
