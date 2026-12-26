import type { Point } from "./types";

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
