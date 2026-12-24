import type { Arc } from "./camera";

/** Draws one arc with the pen as it is set. */
export const traceArc = (
  context: CanvasRenderingContext2D,
  [from, bend, to]: Arc
): void => {
  context.beginPath();
  context.moveTo(from.x, from.y);
  context.quadraticCurveTo(bend.x, bend.y, to.x, to.y);
  context.stroke();
};

/** Two lines are twice as many persons; twenty are not twenty times as thick. */
export const widthFor = (count: number): number => 1.25 + Math.log2(count) / 2;
