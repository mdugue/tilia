import { motionTokens } from "./css-token";

/**
 * Runs one glide: `show` draws the moment `progress` (eased, 0 to 1) at
 * `time` (0 to 1) of the way, frame by frame, and `arrive` ends it;
 * `duration` is for a second beat that is longer than the usual glide.
 * Returns how to break it off where it is.
 */
export const glide = (
  show: (progress: number, time: number) => void,
  arrive: () => void,
  duration = motionTokens().glide
): (() => void) => {
  const start = performance.now();
  const ease = motionTokens().moveAt;
  let frame = 0;
  const step = (now: number): void => {
    // A frame can carry a time from before the start.
    const time = Math.min(1, Math.max(0, now - start) / duration);
    if (time < 1) {
      show(ease(time), time);
      frame = requestAnimationFrame(step);
    } else {
      arrive();
    }
  };
  show(0, 0);
  frame = requestAnimationFrame(step);
  return () => {
    cancelAnimationFrame(frame);
  };
};
