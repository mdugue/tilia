/* The size of a person in every tree (D-178), also for the layouts' workers. */

/** The box, in canvas units: a name of two lines over the dates. */
export const PERSON_BOX = { height: 60, width: 188 } as const;

/** Only their colour, the name they are called by, or all of the box. */
export type BoxDetail = "called" | "field" | "whole";

/** From so wide a box on, in pixels, there is that much to read. */
export const CALLED_FROM = 48;
export const WHOLE_FROM = 88;

export const boxDetailAt = (width: number): BoxDetail => {
  if (width >= WHOLE_FROM) {
    return "whole";
  }
  return width >= CALLED_FROM ? "called" : "field";
};
