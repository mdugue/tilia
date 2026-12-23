import { expect, test } from "bun:test";

import {
  fitPapers,
  PAPERS,
  READABLE,
  planTiles,
  recommendedPaper,
  sheetFrame,
  columnName,
  tileName,
} from "../paper";

test("a small tree is recommended on A4, a wide one on larger paper", () => {
  const small = recommendedPaper(fitPapers(250, 180));
  expect(small?.paper.id).toBe("A4");
  const wide = recommendedPaper(fitPapers(1400, 500));
  expect(wide?.paper.id).not.toBe("A4");
  expect(wide?.readability).toBe("good");
});

test("a tree that fits nowhere is offered at a readable size, not advised", () => {
  const fits = fitPapers(20_000, 3000);
  expect(fits[0]?.readability).toBe("tooSmall");
  const readable = fits.at(-1);
  expect(readable?.paper.id).toBe(READABLE);
  expect(readable?.readability).toBe("good");
  // Advice that is too small is no advice: the readable size is.
  expect(recommendedPaper(fits)?.paper.id).toBe(READABLE);
});

test("names too small to draw leave the readable size finite", () => {
  // A fan of many generations: most fields too narrow for any name.
  const sizes = [...Array.from({ length: 40 }, () => 0), 0.5, 1, 2];
  const readable = fitPapers(600, 600, sizes).at(-1);
  expect(readable?.paper.id).toBe(READABLE);
  expect(Number.isFinite(readable?.width)).toBe(true);
  expect(Number.isFinite(readable?.scale)).toBe(true);
});

test("an A1 poster takes several A4 sheets that cover it with overlap", () => {
  const a4 = PAPERS.find((paper) => paper.id === "A4");
  if (!a4) {
    throw new Error("A4 is missing");
  }
  const plan = planTiles(841, 594, a4);
  const coveredW = plan.stepX * (plan.columns - 1) + plan.areaWidth;
  const coveredH = plan.stepY * (plan.rows - 1) + plan.areaHeight;
  expect(coveredW).toBeGreaterThanOrEqual(841);
  expect(coveredH).toBeGreaterThanOrEqual(594);
  // 8 A4 sheets would cover A1 without margins; margins and overlap need 15.
  expect(plan.columns * plan.rows).toBe(15);
});

test("a poster with a few thin names is good when nearly all can be read", () => {
  const sizes = [
    ...Array.from({ length: 3 }, () => 0.5),
    ...Array.from({ length: 97 }, () => 3),
  ];
  const fit = recommendedPaper(fitPapers(250, 180, sizes));
  expect(fit?.readability).toBe("good");
  expect(fit?.share).toBeCloseTo(0.97);
});

test("sheets are named like squares on a map", () => {
  expect(tileName(0, 0)).toBe("A1");
  expect(tileName(2, 1)).toBe("C2");
});

test("columns past Z are named as a spreadsheet names them", () => {
  expect(columnName(0)).toBe("A");
  expect(columnName(25)).toBe("Z");
  expect(columnName(26)).toBe("AA");
  expect(columnName(27)).toBe("AB");
  expect(tileName(52, 0)).toBe("BA1");
});

test("title, legend and margin grow with the sheet, and a legend takes room at its foot", () => {
  const small = sheetFrame(210, 297);
  const large = sheetFrame(700, 1000);
  expect(large.title).toBeGreaterThan(small.title * 3);
  expect(large.text).toBeGreaterThan(small.text * 2);
  expect(large.margin).toBeGreaterThan(small.margin);
  // No legend, no foot; a long one wraps into more rows on a narrow sheet.
  expect(small.foot).toBe(0);
  const entries = Array.from({ length: 8 }, () => 14);
  expect(sheetFrame(210, 297, { legend: entries }).rows.length).toBeGreaterThan(
    sheetFrame(700, 1000, { legend: entries }).rows.length
  );
  // The drawing is fitted between head and foot: a legend makes it smaller.
  const [bare] = fitPapers(180, 240);
  const [withLegend] = fitPapers(180, 240, undefined, "upright", {
    legend: entries,
  });
  expect(withLegend?.scale).toBeLessThan(bare?.scale ?? 0);
});

test("frame sizes stand between the A sizes, from small to large", () => {
  const ids = PAPERS.map((paper) => paper.id);
  for (const frame of ["30x40", "40x50", "50x50", "61x91"]) {
    expect(ids).toContain(frame);
  }
  expect(ids.indexOf("A3")).toBeLessThan(ids.indexOf("30x40"));
  const areas = PAPERS.filter((paper) => paper.id !== "30x40").map(
    (paper) => paper.size[0] * paper.size[1]
  );
  expect(areas).toEqual(areas.toSorted((a, b) => a - b));
});

test("without its title a sheet gives all its height to the drawing", () => {
  const [titled] = fitPapers(600, 1200);
  const [untitled] = fitPapers(600, 1200, undefined, "upright", {
    untitled: true,
  });
  expect(sheetFrame(210, 297, { untitled: true }).head).toBe(0);
  expect(untitled?.scale).toBeGreaterThan(titled?.scale ?? 0);
});
