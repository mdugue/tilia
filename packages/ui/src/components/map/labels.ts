import type { MapView } from "./view";

/** Marks the name of a place that may give way to another name. */
export const LABEL = "data-map-label";
const CROWDED = "data-crowded";
/** Room kept between two names, in pixels. */
const GAP = 4;

interface Box {
  left: number;
  right: number;
  top: number;
  bottom: number;
}

const meet = (a: Box, b: Box): boolean =>
  a.left < b.right + GAP &&
  b.left < a.right + GAP &&
  a.top < b.bottom &&
  b.top < a.bottom;

/**
 * Names that would lie on another are hidden, the later ones first; closer
 * in they come back. The pin itself always stays, and says its name to a
 * pointer that rests on it.
 */
export const thinLabels = (view: MapView, root: HTMLElement): void => {
  const origin = root.getBoundingClientRect();
  const { width } = view.size();
  const kept: Box[] = [];
  const crowded: [Element, boolean][] = [];
  for (const label of root.querySelectorAll(`[${LABEL}]`)) {
    const box = label.getBoundingClientRect();
    const shown =
      !kept.some((other) => meet(box, other)) &&
      box.left >= origin.left &&
      box.right <= origin.left + width;
    if (shown) {
      kept.push(box);
    }
    crowded.push([label, !shown]);
  }
  for (const [label, hide] of crowded) {
    label.toggleAttribute(CROWDED, hide);
  }
};
