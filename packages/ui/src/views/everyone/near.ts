import type { CanvasRect } from "@ui-sdk/core";

import { boxAhead } from "../../components/canvas/ahead";
import type { CanvasView } from "../../components/canvas/canvas";
import { boxDetailAt, OPENING, PERSON_BOX } from "../family/person-size";
import type { BoxDetail } from "../family/person-size";
import { CELL } from "./layout";

/*
 * How much of a person of a large family there is to see (ADR 020, ADR 024):
 * a dot, then the box every tree has, first with the name they are called by
 * and then with all of it. The steps are those of every other tree; only the
 * box is smaller, as large as the place of one dot.
 */

/** The share of its place that a box takes. */
const FILLED = 0.92;

/** How large a box is drawn among the dots, in units of the picture. */
export const BOX_SCALE = (CELL * FILLED) / PERSON_BOX.width;

export const seenDetail = (zoom: number): BoxDetail =>
  boxDetailAt(zoom * BOX_SCALE * PERSON_BOX.width);

/** The zoom at which somebody who was just chosen can be read. */
export const CHOSEN_ZOOM = OPENING.around / BOX_SCALE;

/** What is drawn of the people of a picture: how, and in which part of it. */
export interface Seen {
  /** None while everybody is a dot: those are drawn all at once. */
  box: CanvasRect | null;
  detail: BoxDetail;
}

/**
 * What to draw for a view. The same object as before while the view stays in
 * the part that is drawn already: a move of the hand then draws nothing anew.
 */
export const seenIn = (view: CanvasView, before: Seen | null): Seen => {
  const detail = seenDetail(view.zoom);
  const box = detail === "field" ? null : boxAhead(view, before?.box ?? null);
  return before?.detail === detail && before.box === box
    ? before
    : { box, detail };
};
