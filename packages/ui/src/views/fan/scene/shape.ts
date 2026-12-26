import { arc } from "d3-shape";
import type { DefaultArcObject } from "d3-shape";

import { FAN_GAP, sideGap } from "../layout/fan";

/** A bent card of the fan as numbers, so it can be drawn and moved. */
export interface ArcShape {
  startAngle: number;
  endAngle: number;
  innerRadius: number;
  outerRadius: number;
  /** 1 near the root; the thin slots far out keep less room and corner. */
  scale: number;
}

const HALF = 2;

/**
 * Every fan slot is a small card like a tree node: the same room to its
 * neighbours on all sides and rounded corners, only bent.
 */
const CORNER = 8;
const PAD_RADIUS = 100;

const outline = arc<DefaultArcObject & { corner: number }>()
  .cornerRadius(({ corner }) => corner)
  .padRadius(PAD_RADIUS);

/** The outline as SVG path data. */
export const arcPath = (shape: ArcShape): string => {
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
