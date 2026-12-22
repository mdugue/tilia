import { describe, expect, test } from "bun:test";

import { closeView, homeView, startView } from "../placement";
import type { StartOptions } from "../placement";

const READING = { max: 1, min: 0.75 } as const;
const PADDING = 24;
/** The frame of the tree page at 1280 × 720 with the side panel open. */
const FRAME = { height: 627, width: 728 };

/** A pedigree of five generations: root on the left, 32 rows high. */
const PEDIGREE = { bottom: 1680, left: 0, right: 1404, top: 0 };
/** Root and parents of that pedigree. */
const PEDIGREE_HOME = { bottom: 1270, left: 8, right: 452, top: 410 };

const start = (options: Partial<StartOptions>) =>
  startView({
    bounds: PEDIGREE,
    fitMaxZoom: 8,
    frame: FRAME,
    home: PEDIGREE_HOME,
    minZoom: 0.1,
    padding: PADDING,
    reading: READING,
    ...options,
  });

/** A start that is not left to fitting. */
const placed = (options: Partial<StartOptions>) => {
  const view = start(options);
  if (!view) {
    throw new Error("expected a placed start, not a fit");
  }
  return view;
};

/** Where a canvas rect lands on screen. */
const onScreen = (
  rect: { bottom: number; left: number; right: number; top: number },
  view: { x: number; y: number; zoom: number }
) => ({
  bottom: rect.bottom * view.zoom + view.y,
  left: rect.left * view.zoom + view.x,
  right: rect.right * view.zoom + view.x,
  top: rect.top * view.zoom + view.y,
});

describe("startView", () => {
  test("content that can be read whole is left to fitting", () => {
    const small = { bottom: 300, left: 0, right: 400, top: 0 };
    expect(start({ bounds: small, home: small })).toBeNull();
  });

  test("a pedigree too tall to read shows root and parents whole", () => {
    const view = placed({});
    const home = onScreen(PEDIGREE_HOME, view);
    expect(home.top).toBeGreaterThanOrEqual(PADDING - 0.001);
    expect(home.bottom).toBeLessThanOrEqual(FRAME.height - PADDING + 0.001);
    expect(home.left).toBeGreaterThanOrEqual(PADDING - 0.001);
  });

  test("a pedigree starts with its root at the left edge, not in the middle", () => {
    const view = placed({});
    const chart = onScreen(PEDIGREE, view);
    expect(chart.left).toBeCloseTo(PADDING);
    // The rest of the frame holds the older generations.
    expect(chart.right).toBeGreaterThan(FRAME.width);
  });

  test("a view is never closer than the reading zoom when it starts", () => {
    const tall = { bottom: 20_000, left: 0, right: 2000, top: 0 };
    const home = { bottom: 10_050, left: 950, right: 1050, top: 9950 };
    const view = placed({ bounds: tall, home });
    expect(view.zoom).toBe(READING.min);
    // Home in the middle: there is tree on every side of it.
    const shown = onScreen(home, view);
    expect((shown.left + shown.right) / 2).toBeCloseTo(FRAME.width / 2);
    expect((shown.top + shown.bottom) / 2).toBeCloseTo(FRAME.height / 2);
  });

  test("without a home, large content is left to fitting", () => {
    expect(start({ home: undefined })).toBeNull();
  });
});

describe("startView limits", () => {
  test("a frame without room inside its padding is left to fitting", () => {
    expect(start({ frame: { height: 0, width: 0 } })).toBeNull();
    expect(start({ frame: { height: 40, width: 300 } })).toBeNull();
  });

  test("never asks for less than the viewport allows", () => {
    const view = placed({ frame: { height: 120, width: 200 }, minZoom: 0.3 });
    expect(view.zoom).toBe(0.3);
  });
});

describe("homeView", () => {
  test("leaves no empty room at an edge while content lies past the other", () => {
    const view = homeView(PEDIGREE, PEDIGREE_HOME, FRAME, 1, PADDING);
    expect(onScreen(PEDIGREE, view).left).toBeCloseTo(PADDING);
  });
});

describe("closeView", () => {
  test("a box stands in the middle at the zoom asked for", () => {
    const box = { bottom: 60, left: 100, right: 140, top: 40 };
    const view = closeView(box, FRAME, 4, PADDING);
    expect(view.zoom).toBe(4);
    const seen = onScreen(box, view);
    expect(seen.left + seen.right).toBeCloseTo(FRAME.width);
    expect(seen.top + seen.bottom).toBeCloseTo(FRAME.height);
  });

  test("a box a little too large for it is shown whole", () => {
    const box = { bottom: 100, left: 0, right: 200, top: 0 };
    const seen = onScreen(box, closeView(box, FRAME, 4, PADDING));
    expect(seen.left).toBeCloseTo(PADDING);
    expect(seen.right).toBeCloseTo(FRAME.width - PADDING);
  });

  test("what is far longer than the frame shows its beginning", () => {
    const life = { bottom: 4, left: 50, right: 1050, top: 0 };
    const view = closeView(life, FRAME, 4, PADDING);
    expect(view.zoom).toBe(2);
    expect(onScreen(life, view).left).toBeCloseTo(PADDING);
  });
});
