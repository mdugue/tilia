import { arc } from "d3-shape";
import type { DefaultArcObject } from "d3-shape";

import { FAN_GAP, sideGap } from "../layout/fan";
import type { Point } from "../layout/types";
import { num } from "./format";

/**
 * The outline of a slot as numbers, so it can be drawn and moved: a bent
 * card in the fan, a box in the pedigree.
 */
export type SceneShape =
  | {
      kind: "arc";
      startAngle: number;
      endAngle: number;
      innerRadius: number;
      outerRadius: number;
      /** 1 near the root; the thin slots far out keep less room and corner. */
      scale: number;
    }
  | {
      kind: "box";
      x: number;
      y: number;
      width: number;
      height: number;
      scale: number;
    };

const HALF = 2;

/**
 * Every fan slot is a small card like a tree node: the same room to its
 * neighbours on all sides and rounded corners, only bent.
 */
const CORNER = 8;
const PAD_RADIUS = 100;
/** `rounded-xl`, like every other person frame. */
export const BOX_RADIUS = 12;

const outline = arc<DefaultArcObject & { corner: number }>()
  .cornerRadius(({ corner }) => corner)
  .padRadius(PAD_RADIUS);

const arcPath = (shape: Extract<SceneShape, { kind: "arc" }>): string => {
  const middle = (shape.innerRadius + shape.outerRadius) / HALF;
  const arcLength = (shape.endAngle - shape.startAngle) * middle;
  const gap = FAN_GAP * shape.scale;
  return (
    outline({
      corner: CORNER * shape.scale,
      endAngle: shape.endAngle,
      innerRadius: shape.innerRadius === 0 ? 0 : shape.innerRadius + gap / HALF,
      outerRadius: shape.outerRadius - gap / HALF,
      padAngle: sideGap(arcLength) / PAD_RADIUS,
      startAngle: shape.startAngle,
    }) ?? ""
  );
};

const boxPath = ({
  x,
  y,
  width,
  height,
  scale,
}: Extract<SceneShape, { kind: "box" }>): string => {
  const radius = BOX_RADIUS * scale;
  const r = num(radius);
  const corner = (dx: number, dy: number) =>
    `a${r},${r} 0 0 1 ${num(dx * radius)},${num(dy * radius)}`;
  return [
    `M${num(x + radius)},${num(y)}`,
    `h${num(width - radius * HALF)}`,
    corner(1, 1),
    `v${num(height - radius * HALF)}`,
    corner(-1, 1),
    `h${num(radius * HALF - width)}`,
    corner(-1, -1),
    `v${num(radius * HALF - height)}`,
    corner(1, -1),
    "Z",
  ].join("");
};

/** The outline as SVG path data. */
export const shapePath = (shape: SceneShape): string =>
  shape.kind === "arc" ? arcPath(shape) : boxPath(shape);

/** An elbow connector of the pedigree: across, along the column gap, across. */
export const elbowPath = (points: readonly Point[]): string => {
  const [from, bend, turn, to] = points;
  if (!(from && bend && turn && to)) {
    return "";
  }
  return `M${num(from.x)},${num(from.y)}H${num(bend.x)}V${num(turn.y)}H${num(to.x)}`;
};
