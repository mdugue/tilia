import { describe, expect, test } from "bun:test";

import {
  closeView,
  fitView,
  freeFrame,
  homeView,
  keepIn,
  startView,
} from "../placement";
import type { StartOptions } from "../placement";

const OPENING = { around: 0.75, whole: 0.75 } as const;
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
    opening: OPENING,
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
    expect(view.zoom).toBe(OPENING.around);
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

describe("fitView", () => {
  const limits = { max: 1, min: 0.05 };

  test("shows all of it", () => {
    const { x, zoom } = fitView(PEDIGREE, FRAME, limits, PADDING);
    expect(PEDIGREE.left * zoom + x).toBeGreaterThanOrEqual(PADDING);
    expect(PEDIGREE.right * zoom + x).toBeLessThanOrEqual(
      FRAME.width - PADDING
    );
  });

  test("shows the middle of what no zoom allowed shows whole", () => {
    const wide = { bottom: 1000, left: 0, right: 30_000, top: 0 };
    const { x, y, zoom } = fitView(wide, FRAME, limits, PADDING);
    expect(zoom).toBe(limits.min);
    expect((FRAME.width / 2 - x) / zoom).toBeCloseTo(15_000);
    expect((FRAME.height / 2 - y) / zoom).toBeCloseTo(500);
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

describe("what lies over a picture", () => {
  const frame = { height: 600, width: 1000 };
  const wide = { bottom: 100, left: 0, right: 900, top: 0 };
  const tall = { bottom: 900, left: 0, right: 100, top: 0 };
  /** The life card, at the lower right. */
  const card = { bottom: 590, left: 650, right: 990, top: 350 };

  test("leaves the side where the content gets largest", () => {
    expect(freeFrame(frame, [card], tall, PADDING)).toEqual({
      height: 600,
      left: 0,
      top: 0,
      width: 650,
    });
    expect(freeFrame(frame, [card], wide, PADDING)).toEqual({
      height: 350,
      left: 0,
      top: 0,
      width: 1000,
    });
  });

  test("is no matter where it lies beside the frame", () => {
    const below = { bottom: 700, left: 0, right: 1000, top: 600 };
    expect(freeFrame(frame, [below], wide, PADDING)).toEqual({
      ...frame,
      left: 0,
      top: 0,
    });
  });
});

describe("who is held while a button zooms", () => {
  const free = { height: 600, left: 0, top: 0, width: 800 };
  const person = { bottom: 60, left: 0, right: 188, top: 0 };

  test("stays where they are as long as they are whole", () => {
    const view = { x: 100, y: 100, zoom: 1 };
    expect(keepIn(view, person, free, PADDING)).toEqual(view);
  });

  test("comes in from the edge they would grow over", () => {
    const view = keepIn({ x: -60, y: 590, zoom: 1.5 }, person, free, PADDING);
    expect(view.x).toBe(PADDING);
    expect(view.y).toBe(600 - PADDING - 90);
  });

  test("is in the middle where they are larger than the frame", () => {
    const view = keepIn({ x: 0, y: 0, zoom: 8 }, person, free, PADDING);
    expect(view.x + 94 * 8).toBeCloseTo(400);
  });
});

describe("the nearest relatives", () => {
  const near = { bottom: 1000, left: 0, right: 600, top: 500 };
  const opening = { around: 0.75, whole: 0.5 };

  test("are in view from the start where they can be read", () => {
    const shown = onScreen(near, placed({ near, opening }));
    expect(shown.right).toBeLessThanOrEqual(FRAME.width);
    expect(shown.bottom).toBeLessThanOrEqual(FRAME.height);
  });

  test("are left out where there is no room for all of them", () => {
    const far = { ...near, right: 5000 };
    expect(placed({ near: far, opening })).toEqual(placed({ opening }));
  });
});
