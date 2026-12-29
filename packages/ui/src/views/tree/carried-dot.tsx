import { tintStyle } from "../family/person-box";
import type { TintOf } from "../family/tints";
import { PLACED, useArriving } from "./carry";

/** One person of many who are drawn in a few strokes. */
export interface Spot {
  personId: string;
  x: number;
  y: number;
}

/** Dots as one path: a line of no length with round ends. */
export const dotPath = (dots: readonly Spot[]): string =>
  dots.map(({ x, y }) => `M${x.toFixed(2)} ${y.toFixed(2)}h0`).join("");

const NOBODY: ReadonlySet<string> = new Set();

/**
 * The places of the persons in such a drawing: nothing to see, but they know
 * where to fly (`CARRIES` in `carry.ts`). Of a large one only for those who
 * are on their way to it.
 */
export const CarriedDots = ({
  dots,
  except = NOBODY,
  tintOf,
}: {
  dots: readonly Spot[];
  /** Those who are drawn as elements of their own. */
  except?: ReadonlySet<string>;
  /** Their colour, in which they leave. */
  tintOf: TintOf;
}) => {
  const arriving = useArriving();
  return dots
    .filter(
      ({ personId }) =>
        (dots.length <= PLACED || arriving.has(personId)) &&
        !except.has(personId)
    )
    .map(({ personId, x, y }) => (
      <circle
        cx={x}
        cy={y}
        data-carries={personId}
        fill="none"
        key={personId}
        r={1}
        style={tintStyle(tintOf(personId))}
      />
    ));
};
