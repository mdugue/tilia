import { expect, test } from "bun:test";

import type { Life } from "../../family/rows";
import { AXIS, layoutAt } from "../layout";
import type { TimeRow } from "../rows";
import { createZoom } from "../zoom";

const rows = Array.from({ length: 100 }, (_unused, index): TimeRow & Life => ({
  generation: 0,
  kind: "life",
  personId: `p${index}`,
  years: { born: true, ends: true, from: 1800, to: 1860 },
}));

/** What the zoom reads and moves of the page. */
const page = () => {
  const view = {
    clientHeight: 600,
    clientWidth: 800,
    dispatchEvent: () => true,
    scrollLeft: 0,
    scrollTop: 0,
  };
  const lives = { dataset: {} };
  return {
    // oxlint-disable-next-line typescript/no-unsafe-type-assertion -- the few parts of an element the zoom needs
    lives: lives as unknown as HTMLElement,
    // oxlint-disable-next-line typescript/no-unsafe-type-assertion -- as above
    scroller: view as unknown as HTMLElement,
    view,
  };
};

test("a zoom taken back before it was drawn holds on to nothing", () => {
  const { lives, scroller, view } = page();
  let shown = 1;
  const zoom = createZoom((next) => {
    shown = next;
  });
  const draw = (): void => {
    const layout = layoutAt(rows, new Map(), shown);
    zoom.drawn({ axis: { from: 1800, scale: 2 * shown, width: 800 }, layout });
  };
  zoom.attach(scroller, lives);
  draw();
  const at = { x: 400, y: AXIS + 100 };
  zoom.byHand(1.2, at);
  // Not nearer than all of it: the zoom that is on the page.
  zoom.byHand(0.5, at);
  expect(shown).toBe(1);

  view.scrollTop = 1000;
  zoom.byHand(1.2, at);
  draw();
  expect(view.scrollTop).toBeGreaterThan(900);
  zoom.stop();
});
