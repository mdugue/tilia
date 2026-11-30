import { describe, expect, test } from "bun:test";

import { projectNameFromFolder } from "../folder";
import { cropToPixels, fitWithin } from "../thumbnail";

describe("fitWithin", () => {
  test("limits the longer edge to 256 px and keeps the aspect ratio", () => {
    expect(fitWithin(4000, 3000)).toEqual({ height: 192, width: 256 });
    expect(fitWithin(600, 2400)).toEqual({ height: 256, width: 64 });
  });

  test("never scales up and never collapses to zero", () => {
    expect(fitWithin(100, 50)).toEqual({ height: 50, width: 100 });
    expect(fitWithin(10_000, 1)).toEqual({ height: 1, width: 256 });
  });
});

describe("cropToPixels", () => {
  test("uses the whole image without a crop", () => {
    expect(cropToPixels(800, 600)).toEqual({
      height: 600,
      width: 800,
      x: 0,
      y: 0,
    });
  });

  test("converts fractions to pixels", () => {
    expect(
      cropToPixels(800, 600, { height: 0.5, width: 0.25, x: 0.5, y: 0.25 })
    ).toEqual({ height: 300, width: 200, x: 400, y: 150 });
  });

  test("clamps a crop that leaves the image", () => {
    expect(
      cropToPixels(100, 100, { height: 2, width: 0.9, x: 0.5, y: -1 })
    ).toEqual({ height: 100, width: 50, x: 50, y: 0 });
    expect(cropToPixels(100, 100, { height: 0, width: 0, x: 1, y: 1 })).toEqual(
      { height: 1, width: 1, x: 99, y: 99 }
    );
  });
});

describe("projectNameFromFolder", () => {
  test("strips the .tilia suffix", () => {
    expect(projectNameFromFolder("Familie Müller.tilia")).toBe(
      "Familie Müller"
    );
    expect(projectNameFromFolder("Archiv.TILIA")).toBe("Archiv");
    expect(projectNameFromFolder("Plain")).toBe("Plain");
    expect(projectNameFromFolder(".tilia")).toBe("Tilia");
  });
});
