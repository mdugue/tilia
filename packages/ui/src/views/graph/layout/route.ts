import type { LayoutNode, Point } from "./types";

const isBetween = (a: Point, b: Point, c: Point): boolean =>
  (a.x === b.x && b.x === c.x) || (a.y === b.y && b.y === c.y);

/** The route without points that are no bends. */
export const tidy = (points: readonly Point[]): Point[] => {
  const route: Point[] = [];
  for (const point of points) {
    const last = route.at(-1);
    const before = route.at(-2);
    if (last && last.x === point.x && last.y === point.y) {
      continue;
    }
    if (last && before && isBetween(before, last, point)) {
      route.pop();
    }
    route.push(point);
  }
  return route;
};

export const middleOf = ({ height, width, x, y }: LayoutNode): Point => ({
  x: x + width / 2,
  y: y + height / 2,
});

/**
 * From a partner to the union beside or right below them, as far as its
 * middle: from afar it is only a joint, and they are only a dot in the middle
 * of their box. `styles.css` leaves out what lies under a box that is seen.
 */
export const partnerWay = (
  from: LayoutNode,
  union: LayoutNode,
  /** An empty place, or somebody next to one: there is no dot of it. */
  isPending: boolean
): Point[] => {
  const end = middleOf(union);
  const { x, y } = middleOf(from);
  if (x === end.x) {
    return [{ x, y: from.y + from.height }, end];
  }
  const edge = end.x > x ? from.x + from.width : from.x;
  return [{ x: isPending ? edge : x, y }, end];
};

/** Whether a line comes from the middle of a box, out at its side. */
export const isBeside = ([from, to, ...more]: readonly Point[]): boolean =>
  from !== undefined && to?.y === from.y && more.length === 0;
