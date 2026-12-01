/*
 * How every tree variant gets from one picture to the next: what leaves
 * fades first, the rest glides, and what is new appears as it arrives.
 */

/** How long the glide takes: `--tilia-glide`. */
export const GLIDE_MS = 240;
/** What leaves fades for this long before the rest moves. */
export const EXIT_MS = 110;
/** New parts appear over the last part of the move. */
const ENTER_FROM = 0.45;

export const easeOut = (time: number): number => 1 - (1 - time) ** 3;

/** How far a new part has appeared at `time` (0 to 1) of the glide. */
export const enterOpacity = (time: number): number =>
  Math.max(0, (time - ENTER_FROM) / (1 - ENTER_FROM));

export const prefersReducedMotion = (): boolean =>
  globalThis.matchMedia?.("(prefers-reduced-motion: reduce)").matches ?? false;

/** What leaves: it fades before the next picture comes. */
export const LEAVING =
  "pointer-events-none opacity-0 transition-opacity duration-100 ease-linear";
