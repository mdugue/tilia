import type { CanvasRect } from "@ui-sdk/core";

import { boxAhead } from "../../components/canvas/ahead";
import type { CanvasView } from "../../components/canvas/canvas";

/*
 * How much of a person there is to see, by how much room they have on screen
 * (ADR 020): a dot, a face in its place, the first name under it, the
 * whole name and the years, at last the box every tree has. Nobody moves for it. A person's room is the way
 * down to the partner below them, the narrowest there is in the picture.
 */

export type Nearness = "dot" | "face" | "first-name" | "name" | "box";

/** From so much room on, in pixels, there is that much to see. */
const FACE = 18;
const FIRST_NAME = 44;
const NAME = 82;
/** The box of a person as in every other tree (`family/person-box.tsx`). */
const BOX = 150;

/** The room at which a person is large enough: no picture zooms in further. */
export const CLOSEST = 170;
/** The room a small family opens with at most, and is fitted into. */
export const FITTING = 110;
/** The room around somebody who was just chosen: they have a face and a name. */
export const CHOSEN = 48;

export const nearnessOf = (room: number): Nearness => {
  if (room >= BOX) {
    return "box";
  }
  if (room >= NAME) {
    return "name";
  }
  if (room >= FIRST_NAME) {
    return "first-name";
  }
  return room >= FACE ? "face" : "dot";
};

/** What is drawn of the people of a picture: how, and in which part of it. */
export interface Seen {
  /** None while everybody is a dot: those are drawn all at once. */
  box: CanvasRect | null;
  nearness: Nearness;
}

/**
 * What to draw for a view. The same object as before while the view stays in
 * the part that is drawn already: a move of the hand then draws nothing anew.
 */
export const seenIn = (
  view: CanvasView,
  /** The room of a person in canvas units. */
  next: number,
  before: Seen | null
): Seen => {
  const nearness = nearnessOf(view.zoom * next);
  const box = nearness === "dot" ? null : boxAhead(view, before?.box ?? null);
  return before?.nearness === nearness && before.box === box
    ? before
    : { box, nearness };
};
