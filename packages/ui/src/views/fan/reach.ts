import type { Lens } from "../../state/router";
import { slotGeneration } from "./layout/nav";
import type { AhnentafelSlots } from "./layout/types";

/** The ancestor charts among the tree page's variants. */
export type ChartMode = Extract<Lens, "fan" | "pedigree">;

/**
 * A chart shows every ancestor who is known, up to so many generations: a
 * slot of the next one would be thinner than a hair even close up.
 */
export const MOST_GENERATIONS = 12;
/** Who has no known parents still stands in something like a fan. */
const LEAST_GENERATIONS = 2;

/** How many generations a chart needs for everybody in the slots. */
export const generationsIn = (
  slots: AhnentafelSlots,
  /** A place for each missing parent, one generation further out. */
  places: boolean
): number => {
  const last = slots.findLastIndex((personId) => personId !== null);
  const known = last > 0 ? slotGeneration(last) : 0;
  return Math.min(
    MOST_GENERATIONS,
    Math.max(LEAST_GENERATIONS, known + (places ? 1 : 0))
  );
};
