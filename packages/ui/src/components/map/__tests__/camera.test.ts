import { describe, expect, test } from "bun:test";

import { kilometres } from "@urahn/core";

import {
  arcBetween,
  frameOn,
  pointOnArc,
  project,
  toGeo,
  toWorld,
  zoomedAt,
} from "../camera";

const DRESDEN = { lat: 51.05, lng: 13.74 };
const NEW_YORK = { lat: 40.71, lng: -74.01 };
const SIZE = { height: 600, width: 800 };

describe("the camera of a map", () => {
  test("a place comes back from the world it was put into", () => {
    const back = toGeo(toWorld(DRESDEN));
    expect(back.lat).toBeCloseTo(DRESDEN.lat, 6);
    expect(back.lng).toBeCloseTo(DRESDEN.lng, 6);
  });

  test("everything it is laid on is inside the picture, with room", () => {
    const camera = frameOn([DRESDEN, NEW_YORK], SIZE, { padding: 50 });
    for (const point of [DRESDEN, NEW_YORK]) {
      const { x, y } = project(camera, SIZE, point);
      expect(x).toBeGreaterThanOrEqual(49);
      expect(x).toBeLessThanOrEqual(751);
      expect(y).toBeGreaterThanOrEqual(49);
      expect(y).toBeLessThanOrEqual(551);
    }
  });

  test("zooming holds the point under the pointer", () => {
    const camera = frameOn([DRESDEN], SIZE, { padding: 50 });
    const held = { x: 200, y: 100 };
    const before = project(camera, SIZE, DRESDEN);
    const after = project(zoomedAt(camera, SIZE, 1, held), SIZE, DRESDEN);
    expect(after.x - held.x).toBeCloseTo((before.x - held.x) * 2, 4);
    expect(after.y - held.y).toBeCloseTo((before.y - held.y) * 2, 4);
  });

  test("an arc begins and ends at its places", () => {
    const [from, to] = [toWorld(DRESDEN), toWorld(NEW_YORK)];
    const arc = arcBetween(from, to);
    expect(pointOnArc(arc, 0)).toEqual(from);
    expect(pointOnArc(arc, 1).x).toBeCloseTo(to.x, 9);
  });

  test("distances are those of a globe", () => {
    expect(kilometres(DRESDEN, NEW_YORK)).toBeGreaterThan(6300);
    expect(kilometres(DRESDEN, NEW_YORK)).toBeLessThan(6600);
  });
});
