/** How the charts are painted: hatching for implex, badges. */
export const HATCH_SIZE = 6;
const HATCH_STEP = 45;
export const HATCH_WIDTH = 1.4;
export const HATCH_OPACITY = 0.45;
export const BADGE_RADIUS = 7.5;
export const BADGE_FONT = 7.5;
export const BADGE_TEXT_SHIFT = 2.6;

export const hatchRotation = (variant: number): number =>
  HATCH_STEP * (variant + 1);
