import { Easing, interpolate } from "remotion";

/** The one curve for things that arrive: fast out, soft landing. */
export const ARRIVE = Easing.bezier(0.16, 1, 0.3, 1);
/** For the camera and the pointer: soft start, soft stop. */
export const GLIDE = Easing.bezier(0.65, 0, 0.35, 1);

/** 0 → 1 from `start` over `length` frames, held at both ends. */
export const progress = (
  frame: number,
  start: number,
  length: number,
  easing = ARRIVE
): number =>
  interpolate(frame, [start, start + length], [0, 1], {
    easing,
    extrapolateLeft: "clamp",
    extrapolateRight: "clamp",
  });

/** A line of text that rises into place and fades in. */
export const rise = (frame: number, start: number, length: number) => {
  const done = progress(frame, start, length);
  return { opacity: done, translate: `0px ${(1 - done) * 28}px` };
};
