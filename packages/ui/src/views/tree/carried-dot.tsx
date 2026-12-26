import { tintStyle } from "../family/person-box";
import type { Tint } from "../family/tints";

/**
 * The place of one person in a drawing that shows its persons in a few
 * strokes: nothing to see, but they know where to fly
 * (`CARRIES` in `carry.ts`).
 */
export const CarriedDot = ({
  personId,
  tint,
  x,
  y,
}: {
  personId: string;
  /** Their colour, in which they leave. */
  tint: Tint;
  x: number;
  y: number;
}) => (
  <circle
    cx={x}
    cy={y}
    data-carries={personId}
    fill="none"
    r={1}
    style={tintStyle(tint)}
  />
);
