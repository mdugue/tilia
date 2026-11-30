import type { Point } from "./types";

const DEFAULT_RADIUS = 6;

const distance = (a: Point, b: Point): number =>
  Math.hypot(b.x - a.x, b.y - a.y);

/** The point `length` away from `from` on the way to `to`. */
const towards = (from: Point, to: Point, length: number): Point => {
  const total = distance(from, to);
  if (total === 0) {
    return from;
  }
  const ratio = length / total;
  return {
    x: from.x + (to.x - from.x) * ratio,
    y: from.y + (to.y - from.y) * ratio,
  };
};

const format = (value: number): string => String(Math.round(value * 100) / 100);

const at = (point: Point): string => `${format(point.x)} ${format(point.y)}`;

/**
 * SVG path through a routed polyline with rounded bends. Renderer-neutral:
 * used by the React Flow edge and usable by a print / PDF renderer.
 */
export const routePath = (
  points: readonly Point[],
  radius = DEFAULT_RADIUS
): string => {
  const [first, ...rest] = points;
  if (!first) {
    return "";
  }
  const parts = [`M ${at(first)}`];
  let previous = first;
  for (const [index, corner] of rest.entries()) {
    const next = rest[index + 1];
    if (next) {
      const cut = Math.min(
        radius,
        distance(previous, corner) / 2,
        distance(corner, next) / 2
      );
      const entry = towards(corner, previous, cut);
      const exit = towards(corner, next, cut);
      parts.push(`L ${at(entry)}`, `Q ${at(corner)} ${at(exit)}`);
      previous = exit;
    } else {
      parts.push(`L ${at(corner)}`);
    }
  }
  return parts.join(" ");
};
