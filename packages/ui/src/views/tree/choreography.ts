import { motionTokens } from "../../lib/css-token";
import { isStyled } from "./glide";
import type { Box } from "./shapes";

/*
 * One view of the family becomes the next in one movement (ADR 026), and this
 * is its score. The old view has faded at the press. Then
 *
 * 1. the ground of the new one comes (axis, headings, rows, map), so that
 *    there is something to arrive on (`.urahn-lens-in`),
 * 2. the persons set off in a wave: from the person who is chosen outwards,
 *    else from the top down,
 * 3. what belongs to a place follows the same wave a little later: the rest
 *    of a row, those who were not in sight before, and the lines, which grow
 *    out of where the wave began,
 * 4. what is said about it (names of places, unions) and what lies over it
 *    (tools, life card) come last.
 */

/** One person, from their old place to the new one. */
export const FLIGHT_MS = 400;
/** The last sets off so much later than the first. */
const WAVE_MS = 180;
/** From the first who sets off to the last who arrives. */
export const CROSSING_MS = FLIGHT_MS + WAVE_MS;
/** Who follows comes when whoever flies to the same place is nearly there. */
const FOLLOWS = FLIGHT_MS * 0.5;
const COMES_MS = 220;
/** What comes last begins here. */
export const LAST_FROM = CROSSING_MS * 0.6;
export const LAST_MS = 240;
/** What comes last also rises, by so many pixels. */
export const RISE = 8;

/** When whoever stands at this place sets off, in milliseconds. */
export type Wave = (box: Box) => number;

const NO_WAVE: Wave = () => 0;

interface Point {
  x: number;
  y: number;
}

const middleOf = ({ height, left, top, width }: Box): Point => ({
  x: left + width / 2,
  y: top + height / 2,
});

/** Persons this near to each other, as a share of the window, are a crowd at one place. */
const ONE_PLACE = 0.25;

/** A wave over `boxes` and where it begins; `lead` is the chosen person. */
export interface Course {
  wave: Wave;
  /** `null` where it runs from the top down. */
  from: Point | null;
  /** How far it runs. */
  reach: number;
}

/** Everybody at once. */
export const AT_ONCE: Course = { from: null, reach: 0, wave: NO_WAVE };

export const courseOf = (
  boxes: Iterable<Box>,
  lead: Box | null,
  height: number
): Course => {
  const points = [...boxes]
    .map(middleOf)
    .filter(({ y }) => y >= 0 && y <= height);
  if (points.length === 0) {
    return AT_ONCE;
  }
  const xs = points.map(({ x }) => x);
  const ys = points.map(({ y }) => y);
  const top = Math.min(...ys);
  const isOnePlace =
    points.length > 1 &&
    Math.max(...ys) - top < height * ONE_PLACE &&
    Math.max(...xs) - Math.min(...xs) < height * ONE_PLACE;
  const centre = isOnePlace
    ? {
        x: (Math.min(...xs) + Math.max(...xs)) / 2,
        y: (top + Math.max(...ys)) / 2,
      }
    : null;
  const from = lead ? middleOf(lead) : centre;
  const away = ({ x, y }: Point): number =>
    from ? Math.hypot(x - from.x, y - from.y) : y - top;
  const reach = Math.max(1, ...points.map(away));
  return {
    from,
    reach,
    wave: (box) =>
      WAVE_MS * Math.min(1, Math.max(0, away(middleOf(box)) / reach)),
  };
};

const come = (
  element: Element,
  delay: number,
  duration = COMES_MS,
  rise = 0
): void => {
  element.animate(
    // Where it comes from; it ends as it is drawn.
    [
      {
        offset: 0,
        opacity: 0,
        ...(rise > 0 ? { translate: `0 ${rise}px` } : {}),
      },
    ],
    { delay, duration, easing: motionTokens().ease, fill: "backwards" }
  );
};

/** So many are seen to come one after the other; a view shows no more. */
const MOST_FOLLOW = 160;
/** So many lines grow; of more the browser would paint too much at once. */
const MOST_LINES = 400;

/**
 * What comes with the place of a person: their row, else themselves. A row
 * is seen to its end while its person is still on the way to it.
 */
const withPlace = (element: Element): Element =>
  element.closest("tr, li") ?? element;

const isInSight = ({ height, top }: Box): boolean =>
  top + height > 0 && top < window.innerHeight;

/** The lines grow out of where the wave began, as those they join arrive. */
const growLines = (lines: Element, { from, reach }: Course): void => {
  const origin = lines.getBoundingClientRect();
  const scale = origin.width;
  const count = lines.childElementCount;
  if (!from || scale === 0 || count === 0 || count > MOST_LINES) {
    come(lines, FOLLOWS + WAVE_MS / 2);
    return;
  }
  const x = (from.x - origin.left) / scale;
  const y = (from.y - origin.top) / scale;
  // Around the lines beyond the last person as well.
  const far = (Math.max(reach, window.innerWidth) * 1.2) / scale;
  const circle = (radius: number): string =>
    `circle(${radius}px at ${x}px ${y}px)`;
  lines.animate([{ clipPath: circle(0) }, { clipPath: circle(far) }], {
    delay: FOLLOWS,
    duration: WAVE_MS + COMES_MS,
    easing: "ease-in-out",
    fill: "backwards",
  });
};

interface Scene {
  course: Course;
  /** Those who fly to their place, with the part of the view they become. */
  flying: ReadonlySet<Element | null>;
  /** Everybody the new view shows. */
  persons: Iterable<Element>;
  view: Element;
}

/**
 * Lets everything of the new view come that nobody flies to. All of it is
 * read before any of it is moved.
 */
export const setScene = ({ course, flying, persons, view }: Scene): void => {
  const following = new Map<Element, number>();
  for (const person of persons) {
    const element = withPlace(person);
    if (following.size < MOST_FOLLOW && !flying.has(element)) {
      const box = element.getBoundingClientRect();
      if (isInSight(box)) {
        following.set(element, FOLLOWS + course.wave(box));
      }
    }
  }
  const last = [...view.querySelectorAll("[data-scene='last']")].filter(
    (element) => isInSight(element.getBoundingClientRect())
  );
  const lines = [...view.querySelectorAll("[data-scene='lines']")];
  for (const element of lines) {
    growLines(element, course);
  }
  for (const [element, delay] of following) {
    come(element, delay);
  }
  for (const element of last.slice(0, MOST_FOLLOW)) {
    come(element, LAST_FROM, LAST_MS, RISE);
  }
};

const HELD = "data-held";

/** Keeps a new view out of sight until its persons set off for it. */
export const hold = (root: Element): (() => void) => {
  const pane = root.closest(".urahn-lens-in");
  if (isStyled(pane)) {
    pane.setAttribute(HELD, "");
  }
  return () => {
    pane?.removeAttribute(HELD);
  };
};
