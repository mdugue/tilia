/*
 * Motion that runs in script (the Web Animations API) still takes its
 * lengths and curves from the tokens in styles.css, read where it starts.
 */

const MS = /ms$/u;

/** The value of a custom property on the root, or `fallback`. */
export const cssToken = (
  style: CSSStyleDeclaration,
  name: string,
  fallback: string
): string => style.getPropertyValue(name).trim() || fallback;

/** A length token such as `--urahn-glide` ("240ms") in milliseconds. */
export const cssMs = (style: CSSStyleDeclaration, name: string): number =>
  Number(cssToken(style, name, "0ms").replace(MS, "")) || 0;

const BEZIER = /cubic-bezier\((?<points>[^)]*)\)/u;
const NEWTON_STEPS = 8;
const BISECTION_STEPS = 20;
const NEAR = 1e-6;

/** One coordinate of a curve with inner points `a` and `b`, at `t`. */
const bezierAt = (a: number, b: number, t: number): number =>
  3 * a * t * (1 - t) ** 2 + 3 * b * t ** 2 * (1 - t) + t ** 3;

/** How fast that coordinate changes at `t`. */
const bezierSlope = (a: number, b: number, t: number): number =>
  3 * a * (1 - t) ** 2 + 6 * (b - a) * t * (1 - t) + 3 * (1 - b) * t ** 2;

/** The cubic Bézier curve through (0, 0), (x1, y1), (x2, y2), (1, 1) as a function of time. */
export const cubicBezier = (
  x1: number,
  y1: number,
  x2: number,
  y2: number
): ((time: number) => number) => {
  const solve = (x: number): number => {
    let t = x;
    for (let step = 0; step < NEWTON_STEPS; step += 1) {
      const error = bezierAt(x1, x2, t) - x;
      const d = bezierSlope(x1, x2, t);
      if (Math.abs(error) < NEAR) {
        return t;
      }
      if (Math.abs(d) < NEAR) {
        break;
      }
      t -= error / d;
    }
    let low = 0;
    let high = 1;
    t = x;
    for (let step = 0; step < BISECTION_STEPS; step += 1) {
      if (bezierAt(x1, x2, t) < x) {
        low = t;
      } else {
        high = t;
      }
      t = (low + high) / 2;
    }
    return t;
  };
  return (time) => {
    if (time <= 0) {
      return 0;
    }
    if (time >= 1) {
      return 1;
    }
    return bezierAt(y1, y2, solve(time));
  };
};

/**
 * A curve token such as `--urahn-ease-move` as a function of time, for
 * motion that is drawn frame by frame; `fallback` where the token is not a
 * `cubic-bezier(…)`.
 */
export const cssEasing = (
  style: CSSStyleDeclaration,
  name: string,
  fallback: (time: number) => number
): ((time: number) => number) => {
  const numbers = BEZIER.exec(cssToken(style, name, ""))
    ?.groups?.points?.split(",")
    .map(Number);
  if (numbers?.length !== 4 || numbers.some(Number.isNaN)) {
    return fallback;
  }
  const [x1 = 0, y1 = 0, x2 = 1, y2 = 1] = numbers;
  return cubicBezier(x1, y1, x2, y2);
};
