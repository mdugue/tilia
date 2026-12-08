import { describe, expect, test } from "bun:test";

import { homeView, startView } from "../placement";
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
    padding: PADDING,
    reading: READING,
    ...options,
  });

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
  test("content that can be read whole is fitted and centred", () => {
    const small = { bottom: 300, left: 0, right: 400, top: 0 };
    const view = start({ bounds: small, home: small });
    const shown = onScreen(small, view);
    expect(view.zoom).toBeGreaterThanOrEqual(READING.min);
    expect(shown.left).toBeCloseTo(FRAME.width - shown.right);
    expect(shown.top).toBeCloseTo(FRAME.height - shown.bottom);
  });

  test("a pedigree too tall to read shows root and parents whole", () => {
    const view = start({});
    const home = onScreen(PEDIGREE_HOME, view);
    expect(home.top).toBeGreaterThanOrEqual(PADDING - 0.001);
    expect(home.bottom).toBeLessThanOrEqual(FRAME.height - PADDING + 0.001);
    expect(home.left).toBeGreaterThanOrEqual(PADDING - 0.001);
  });

  test("a pedigree starts with its root at the left edge, not in the middle", () => {
    const view = start({});
    const chart = onScreen(PEDIGREE, view);
    expect(chart.left).toBeCloseTo(PADDING);
    // The rest of the frame holds the older generations.
    expect(chart.right).toBeGreaterThan(FRAME.width);
  });

  test("a view is never closer than the reading zoom when it starts", () => {
    const tall = { bottom: 20_000, left: 0, right: 2000, top: 0 };
    const home = { bottom: 10_050, left: 950, right: 1050, top: 9950 };
    const view = start({ bounds: tall, home });
    expect(view.zoom).toBe(READING.min);
    // Home in the middle: there is tree on every side of it.
    const shown = onScreen(home, view);
    expect((shown.left + shown.right) / 2).toBeCloseTo(FRAME.width / 2);
    expect((shown.top + shown.bottom) / 2).toBeCloseTo(FRAME.height / 2);
  });

  test("without a home, large content is fitted whole", () => {
    const view = start({ home: undefined });
    const chart = onScreen(PEDIGREE, view);
    expect(chart.top).toBeCloseTo(PADDING);
    expect(chart.bottom).toBeCloseTo(FRAME.height - PADDING);
  });
});

describe("homeView", () => {
  test("leaves no empty room at an edge while content lies past the other", () => {
    const view = homeView(PEDIGREE, PEDIGREE_HOME, FRAME, 1, PADDING);
    expect(onScreen(PEDIGREE, view).left).toBeCloseTo(PADDING);
  });
});
