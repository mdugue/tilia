import type { Arc } from "./camera";
import type { Inks } from "./view";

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

/** The line of a life. */
export const LIFE_WIDTH = 2.5;
const RIM = 3;

/** The line of a life on a rim of paper, so it stands out from the rest. */
export const traceLife = (
  context: CanvasRenderingContext2D,
  arc: Arc,
  inks: Inks,
  tone: keyof Inks = "line"
): void => {
  context.strokeStyle = inks.paper;
  context.lineWidth = LIFE_WIDTH + RIM;
  traceArc(context, arc);
  context.strokeStyle = inks[tone];
  context.lineWidth = LIFE_WIDTH;
  traceArc(context, arc);
};

/** Two lines are twice as many persons; twenty are not twenty times as thick. */
export const widthFor = (count: number): number => 1.25 + Math.log2(count) / 2;
