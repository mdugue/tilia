import { afterEach, beforeEach, expect, test } from "bun:test";

import { createMapView } from "../view";

const DRESDEN = { lat: 51.05, lng: 13.74 };
const LEIPZIG = { lat: 51.34, lng: 12.37 };
const NEW_YORK = { lat: 40.71, lng: -74.01 };

const { matchMedia } = globalThis;

beforeEach(() => {
  // Without motion a camera is where it goes at once.
  Object.assign(globalThis, { matchMedia: () => ({ matches: true }) });
});
afterEach(() => {
  Object.assign(globalThis, { matchMedia });
});

test("another size goes on showing what was shown, not the opening", () => {
  const view = createMapView();
  view.frame([DRESDEN, LEIPZIG, NEW_YORK]);
  view.resize({ height: 600, width: 800 });
  const opening = view.camera().zoom;
  view.show([DRESDEN, LEIPZIG]);
  const close = view.camera().zoom;
  view.resize({ height: 590, width: 790 });
  expect(close).toBeGreaterThan(opening + 1);
  expect(view.camera().zoom).toBeCloseTo(close, 0);
  expect(view.isHeld()).toBe(false);
});
