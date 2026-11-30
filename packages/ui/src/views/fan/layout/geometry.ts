import type { Bounds, Point } from "./types";

export const FULL_CIRCLE = Math.PI * 2;
export const QUARTER = Math.PI / 2;
const DEGREES_PER_RADIAN = 180 / Math.PI;

export const toRadians = (degrees: number): number =>
  degrees / DEGREES_PER_RADIAN;

export const toDegrees = (radians: number): number =>
  radians * DEGREES_PER_RADIAN;

/** Angle 0 points up, positive angles turn clockwise. */
export const polar = (radius: number, angle: number): Point => ({
  x: radius * Math.sin(angle),
  y: -radius * Math.cos(angle),
});

/** Maps any angle to (-π, π]. */
export const normalizeAngle = (angle: number): number => {
  const turned = angle % FULL_CIRCLE;
  if (turned > Math.PI) {
    return turned - FULL_CIRCLE;
  }
  return turned <= -Math.PI ? turned + FULL_CIRCLE : turned;
};

export const boundsOf = (points: Point[], margin: number): Bounds => {
  const xs = points.map((point) => point.x);
  const ys = points.map((point) => point.y);
  const minX = Math.min(...xs) - margin;
  const minY = Math.min(...ys) - margin;
  return {
    height: Math.max(...ys) + margin - minY,
    minX,
    minY,
    width: Math.max(...xs) + margin - minX,
  };
};
