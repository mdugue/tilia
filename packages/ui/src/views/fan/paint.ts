import { HATCH_VARIANTS } from "./scene/types";
import type { SceneNode } from "./scene/types";

/** How the charts are painted: hatching for implex, badges, guides. */
export const HATCH_SIZE = 6;
const HATCH_STEP = 45;
export const HATCH_WIDTH = 1.4;
export const HATCH_OPACITY = 0.45;
export const BADGE_RADIUS = 7.5;
export const BADGE_FONT = 7.5;
export const BADGE_TEXT_SHIFT = 2.6;
export const GUIDE_OPACITY = 0.35;

export const hatchRotation = (variant: number): number =>
  HATCH_STEP * (variant % HATCH_VARIANTS) + HATCH_STEP;

/** Empty slots first, so the outlines of persons stay on top. */
export const paintOrder = (nodes: SceneNode[]): SceneNode[] =>
  nodes.toSorted(
    (a, b) => Number(a.sex !== null) - Number(b.sex !== null) || a.sosa - b.sosa
  );
