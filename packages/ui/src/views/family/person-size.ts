/* The size of a person in every tree (D-178), also for the layouts' workers. */

/** The box, in canvas units: a name of two lines over the dates. */
export const PERSON_BOX = { height: 60, width: 188 } as const;

/** Only their colour, the name they are called by, or all of the box. */
export type BoxDetail = "called" | "field" | "whole";

/** From so wide a box on, in pixels, there is that much to read. */
export const CALLED_FROM = 48;
export const WHOLE_FROM = 112;

/*
 * The zoom of every tree of boxes (D-181). It opens with everything in it as
 * long as each box has a name that is read with ease; else around the chosen
 * person.
 */
export const OPENING = {
  /** The zoom around them: the nearest ones are in view, also on a phone. */
  around: 0.5,
  /** Boxes 64 pixels wide: a name is there from 48 on, but small to begin with. */
  whole: 64 / PERSON_BOX.width,
} as const;
/** What every tree of boxes tells the canvas alike. */
export const BOX_VIEW = {
  fitMaxZoom: 1,
  minZoom: 0.05,
  opening: OPENING,
} as const;
/** No box gets larger than this, except to read a smaller one. */
const LARGEST = 1.5;

/** The closest zoom, for the scale of the smallest box in the picture. */
export const closestZoom = (smallest = 1): number =>
  Math.max(LARGEST, 1 / smallest);

export const boxDetailAt = (width: number): BoxDetail => {
  if (width >= WHOLE_FROM) {
    return "whole";
  }
  return width >= CALLED_FROM ? "called" : "field";
};
