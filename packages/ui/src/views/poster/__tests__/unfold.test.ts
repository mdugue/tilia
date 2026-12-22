import { describe, expect, test } from "bun:test";

import { scaleIn, stopsOf, unfoldedAt } from "../unfold";
import type { UnfoldFace, UnfoldScene } from "../unfold";

const SHEET = { height: 594, width: 840 };

/** How near the middle of a panel is. */
const depth = ({ corner, across, down }: UnfoldFace): number =>
  corner[2] + across[2] * 50 + down[2] * 99;

/** The faces turned to the viewer, the nearest first. */
const inSight = ({ faces }: UnfoldScene): UnfoldFace[] =>
  faces.filter(({ out }) => out[2] > 0).toSorted((a, b) => depth(b) - depth(a));

describe("a plan opened in the preview", () => {
  for (const columns of [7, 8]) {
    test(`closed, the cover of ${columns} columns lies on top`, () => {
      const panels = { columns, rows: 3 };
      const [first] = inSight(unfoldedAt(panels, SHEET, 0));
      // The panel at the top right of the back is behind the front's top left.
      expect(first).toMatchObject({ back: true, column: 0, row: 0 });
    });
  }

  test("pulled apart, the lowest row of the front is seen first", () => {
    const panels = { columns: 8, rows: 3 };
    const scene = unfoldedAt(panels, SHEET, 1);
    expect(scene.width).toBeCloseTo(840, 0);
    const nearest = inSight(scene).slice(0, 8);
    expect(nearest.every(({ back, row }) => !back && row === 2)).toBe(true);
  });

  test("open, every panel lies flat in its place", () => {
    const { faces, width, height } = unfoldedAt(
      { columns: 8, rows: 3 },
      SHEET,
      2
    );
    expect(width).toBeCloseTo(840);
    expect(height).toBeCloseTo(594);
    for (const { back, column, corner, row } of faces) {
      if (!back) {
        expect(corner[0]).toBeCloseTo(column * 105);
        expect(corner[1]).toBeCloseTo((row - 3) * 198);
        expect(corner[2]).toBeCloseTo(0);
      }
    }
  });

  test("turned over, only the back is seen", () => {
    const scene = unfoldedAt({ columns: 7, rows: 3 }, SHEET, 3);
    expect(inSight(scene).every(({ back }) => back)).toBe(true);
  });

  test("on its way it never leaves the stage", () => {
    const room = { height: 500, width: 700 };
    const panel = { height: 198, width: 105 };
    for (let at = 0; at <= 3; at += 0.05) {
      const scene = unfoldedAt({ columns: 8, rows: 3 }, SHEET, at);
      const scale = scaleIn(scene, panel, room, 2600);
      for (const { corner } of scene.faces) {
        const [x, y, z] = corner.map(
          (value, axis) => (value - (scene.middle[axis] ?? 0)) * scale
        );
        const nearer = 2600 / (2600 - (z ?? 0));
        expect(Math.abs((x ?? 0) * nearer)).toBeLessThan(355);
        expect(Math.abs((y ?? 0) * nearer)).toBeLessThan(255);
      }
    }
  });

  test("a plan of one row has no strip between closed and open", () => {
    expect(stopsOf({ columns: 5, rows: 1 })).toEqual([
      "closed",
      "open",
      "back",
    ]);
  });
});
