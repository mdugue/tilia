import type { CanvasRect } from "@ui-sdk/core";

/*
 * Which part of a picture is drawn in full: the window and some of what is
 * around it. A move of the hand finds that drawn already, and a large family
 * costs no more than what the window holds.
 */

/** Drawn around the window, as a share of it. */
const AHEAD = 0.35;
/** A part so many times as wide as the window holds too many. */
const TOO_WIDE = 2.6;

/** Whether all of `view` is in `box`. */
export const holds = (box: CanvasRect, view: CanvasRect): boolean =>
  box.left <= view.left &&
  box.top <= view.top &&
  box.right >= view.right &&
  box.bottom >= view.bottom;

/** The part for a view: the same as `before` as long as that one will do. */
export const boxAhead = (
  view: CanvasRect,
  before: CanvasRect | null
): CanvasRect => {
  const width = view.right - view.left;
  const height = view.bottom - view.top;
  if (
    before &&
    holds(before, view) &&
    before.right - before.left <= width * TOO_WIDE
  ) {
    return before;
  }
  return {
    bottom: view.bottom + height * AHEAD,
    left: view.left - width * AHEAD,
    right: view.right + width * AHEAD,
    top: view.top - height * AHEAD,
  };
};

export const isIn = (
  { x, y }: { x: number; y: number },
  box: CanvasRect
): boolean =>
  x >= box.left && x <= box.right && y >= box.top && y <= box.bottom;
