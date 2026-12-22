import { createRng, hashText } from "@urahn/core";

/*
 * The lines on a folded plan's cover: closed curves one around the other,
 * like the heights on a map or the rings of a tree. They come from the
 * names on the plan, so every family has its own.
 */

/** Waves a curve is bent by: how often each goes around. */
const WAVES = [2, 3, 5] as const;
/** How far each wave bends a curve, as a share of its radius. */
const BENDS = [0.13, 0.08, 0.035] as const;
const POINTS = 72;
/** From one curve to the next a wave turns by at most this much. */
const DRIFT = 0.16;

/** `count` curves around `x`, `y`, the widest about `radius` away, as path data. */
export const contoursOf = (
  seed: string,
  {
    x,
    y,
    radius,
    count,
  }: { x: number; y: number; radius: number; count: number }
): string[] => {
  const { next } = createRng(hashText(seed));
  const waves = WAVES.map((times, index) => ({
    bend: (BENDS[index] ?? 0) * (0.7 + next() * 0.6),
    drift: (next() - 0.5) * 2 * DRIFT,
    start: next() * 2 * Math.PI,
    times,
  }));
  return Array.from({ length: count }, (_, ring) => {
    const middle = (radius * (ring + 1)) / count;
    const points = Array.from({ length: POINTS }, (_point, index) => {
      const angle = (index / POINTS) * 2 * Math.PI;
      let away = 1;
      for (const { bend, drift, start, times } of waves) {
        away += bend * Math.sin(times * angle + start + drift * ring);
      }
      return `${(x + Math.cos(angle) * middle * away).toFixed(2)} ${(y + Math.sin(angle) * middle * away).toFixed(2)}`;
    });
    return `M${points.join("L")}Z`;
  });
};
