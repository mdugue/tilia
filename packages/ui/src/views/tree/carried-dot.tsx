import { useCallback } from "react";

import { tintStyle } from "../family/person-box";
import type { TintOf } from "../family/tints";
import { PLACED, useArriving } from "./carry";
import { LEAVING } from "./glide";
import { POINT } from "./shapes";

/** One person of many who are drawn in a few strokes. */
export interface Spot {
  personId: string;
  x: number;
  y: number;
}

/** Dots as one path: a line of no length with round ends. */
export const dotPath = (dots: readonly Spot[]): string =>
  dots.map(({ x, y }) => `M${x.toFixed(2)} ${y.toFixed(2)}h0`).join("");

/**
 * Which dots of a drawing are elements of their own: somebody may fly to them
 * (`CARRIES` in `carry.ts`), and until they are there nothing is seen of them.
 * Of a large drawing that is only who is on their way to it.
 */
export const useOwnDots = (
  dots: readonly Spot[]
): ((spot: Spot) => boolean) => {
  const arriving = useArriving();
  const isSmall = dots.length <= PLACED;
  return useCallback(
    ({ personId }) => isSmall || arriving.has(personId),
    [arriving, isSmall]
  );
};

/** Dots of their own, drawn like those of a path: a stroke of nearly no length. */
export const OwnDots = ({
  dots,
  isPale,
  leaving,
  tintOf,
}: {
  dots: readonly Spot[];
  isPale?: (spot: Spot) => boolean;
  /** Those the next picture does not have. */
  leaving?: (spot: Spot) => boolean;
  tintOf: TintOf;
}) =>
  dots.map((dot) => {
    const { personId, x, y } = dot;
    const pale = isPale?.(dot) ?? false;
    const tint = tintOf(personId);
    return (
      <path
        className={leaving?.(dot) ? LEAVING : undefined}
        d={`M${x - POINT / 2} ${y}h${POINT}`}
        data-carries={personId}
        data-pale={pale ? "" : undefined}
        data-stroke={pale ? "pale" : "lit"}
        key={personId}
        style={{ ...tintStyle(tint), stroke: pale ? undefined : tint }}
      />
    );
  });
