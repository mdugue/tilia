import type { Pick } from "../pick";
import { applyInverse } from "./matrix";
import type { PickArea } from "./scene";

/*
 * What a press on a drawn poster lands on: the page has no shapes to ask,
 * only the outlines of those that stand for something, as the worker
 * wrote them down. The last one drawn at the point is on top.
 */

let probe: CanvasRenderingContext2D | null = null;
const outlines = new WeakMap<PickArea, Path2D>();

const outlineOf = (area: PickArea): Path2D => {
  let outline = outlines.get(area);
  if (!outline) {
    outline = new Path2D(area.d);
    outlines.set(area, outline);
  }
  return outline;
};

/** What stands at the sheet's point `x`, `y`, in its millimetres. */
export const pickIn = (
  areas: readonly PickArea[],
  x: number,
  y: number
): Pick | null => {
  probe ??= document.createElement("canvas").getContext("2d");
  if (!probe) {
    return null;
  }
  for (let at = areas.length - 1; at >= 0; at -= 1) {
    const area = areas[at];
    if (
      !area ||
      x < area.box.left ||
      x > area.box.right ||
      y < area.box.top ||
      y > area.box.bottom
    ) {
      continue;
    }
    const inside = applyInverse(area.matrix, x, y);
    if (inside && probe.isPointInPath(outlineOf(area), inside.x, inside.y)) {
      return area.pick;
    }
  }
  return null;
};

/**
 * What a press at `at` on the screen picked on a drawn sheet of `width`
 * millimetres; `target` is what the press landed on.
 */
export const pickOnSheet = (
  target: Element,
  at: { x: number; y: number },
  areas: readonly PickArea[],
  width: number
): Pick | null => {
  const rect = target
    .closest('[data-slot="poster-drawn"]')
    ?.getBoundingClientRect();
  if (!rect || rect.width <= 0) {
    return null;
  }
  const zoom = rect.width / width;
  return pickIn(areas, (at.x - rect.left) / zoom, (at.y - rect.top) / zoom);
};
