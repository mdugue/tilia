import { polar } from "../../fan/layout/geometry";
import type { ArcShape } from "../../fan/scene/shape";
import type { Point } from "../glide";

/*
 * The outline of a person on the way between a box and the bent card of the
 * fan: both are gone round with as many points, corner for corner, so that
 * each point has a counterpart to go to.
 */

interface BoxOutline extends Point {
  height: number;
  width: number;
  radius: number;
}

/** Points along one side, and along one corner. */
const SIDE = 10;
const CORNER = 4;
const QUARTER = Math.PI / 2;
const TURN = Math.PI * 2;

/** The middle of each corner's arc and where the arc begins, clockwise. */
const CORNERS = [
  { begins: -QUARTER, x: 1, y: -1 },
  { begins: 0, x: 1, y: 1 },
  { begins: QUARTER, x: -1, y: 1 },
  { begins: Math.PI, x: -1, y: -1 },
] as const;

/** A box with round corners, from the middle of its upper left corner on. */
const boxPoints = ({ height, radius, width, x, y }: BoxOutline): Point[] => {
  const across = Math.max(0, width / 2 - radius);
  const down = Math.max(0, height / 2 - radius);
  const round = Math.min(radius, width / 2, height / 2);
  const points: Point[] = [];
  for (const corner of CORNERS) {
    const centre = { x: x + corner.x * across, y: y + corner.y * down };
    const before = points.at(-1);
    const starts = {
      x: centre.x + round * Math.cos(corner.begins),
      y: centre.y + round * Math.sin(corner.begins),
    };
    const from = before ?? {
      x: x - across,
      y: y - down - round,
    };
    for (let step = 1; step <= SIDE; step += 1) {
      points.push({
        x: from.x + ((starts.x - from.x) * step) / SIDE,
        y: from.y + ((starts.y - from.y) * step) / SIDE,
      });
    }
    for (let step = 1; step <= CORNER; step += 1) {
      const angle = corner.begins + (QUARTER * step) / CORNER;
      points.push({
        x: centre.x + round * Math.cos(angle),
        y: centre.y + round * Math.sin(angle),
      });
    }
  }
  return points;
};

/** A picture's units seen from another one: larger, and moved. */
export interface Seen {
  dx: number;
  dy: number;
  k: number;
}

export const AS_IS: Seen = { dx: 0, dy: 0, k: 1 };

export const seenPoint = ({ x, y }: Point, { dx, dy, k }: Seen): Point => ({
  x: x * k + dx,
  y: y * k + dy,
});

/** The room between two cards of the fan, on each side of one. */
const GAP = 2;

/**
 * A box laid round the middle of the fan: what is across becomes the angle,
 * what is down the way to the middle. The disc in the middle is a circle.
 */
const arcPoints = (shape: ArcShape, seen: Seen): Point[] => {
  const { endAngle, innerRadius, outerRadius, startAngle } = shape;
  if (endAngle - startAngle > TURN * 0.99) {
    const flat = boxPoints({ height: 1, radius: 0, width: 1, x: 0, y: 0 });
    return flat.map((point) =>
      seenPoint(polar(outerRadius, Math.atan2(point.x, -point.y)), seen)
    );
  }
  const middle = (innerRadius + outerRadius) / 2;
  const across = Math.max(1, (endAngle - startAngle) * middle - GAP * 2);
  const flat = boxPoints({
    height: Math.max(1, outerRadius - innerRadius - GAP * 2),
    radius: 8 * shape.scale,
    width: across,
    x: 0,
    y: 0,
  });
  return flat.map((point) =>
    seenPoint(
      polar(middle - point.y, (startAngle + endAngle) / 2 + point.x / middle),
      seen
    )
  );
};

export type Outline =
  | { kind: "arc"; seen: Seen; shape: ArcShape }
  | { kind: "box"; box: BoxOutline };

export const outlinePoints = (outline: Outline): Point[] =>
  outline.kind === "arc"
    ? arcPoints(outline.shape, outline.seen)
    : boxPoints(outline.box);

export const closedPath = (points: readonly Point[]): string =>
  `M${points.map(({ x, y }) => `${x.toFixed(2)} ${y.toFixed(2)}`).join("L")}Z`;
