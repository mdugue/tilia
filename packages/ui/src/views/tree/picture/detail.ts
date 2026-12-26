import type { CanvasRect } from "@ui-sdk/core";

import { boxAhead } from "../../../components/canvas/ahead";
import type { CanvasView } from "../../../components/canvas/canvas";
import { boxDetailAt, PERSON_BOX } from "../../family/person-size";
import type { BoxDetail } from "../../family/person-size";
import { LETTERS } from "../../fan/layout/fan";
import { isPerson, rectOf } from "./types";
import type { Part, PersonPart } from "./types";

/** `close`: a bent card so large that it has room for a face. */
export type Detail = BoxDetail | "close";

/** Letters this high, in pixels, can be made out; smaller ones are left out. */
const LEGIBLE = 5;
/** Letters this high are larger than needed: smaller ones say more. */
const LARGE = 19;

/** A box goes by its width, a bent card by its letters. */
const detailAt = (isBent: boolean, size: number): Detail => {
  if (!isBent) {
    return boxDetailAt(size * PERSON_BOX.width);
  }
  const letters = size * LETTERS;
  if (letters >= LARGE) {
    return "close";
  }
  return letters >= LEGIBLE ? "whole" : "field";
};

/** What is near enough to be read, and in which part of the picture. */
export interface Near {
  box: CanvasRect | null;
  /** About one pixel in canvas units, for lines no heavier close up. */
  hair: number;
  /** How much there is to see of a person, by the scale they are drawn at. */
  levels: ReadonlyMap<number, Detail>;
}

export const NOTHING_NEAR: Near = { box: null, hair: 1, levels: new Map() };

/** The same object as before while nothing would be drawn otherwise. */
export const nearIn = (
  view: CanvasView,
  parts: readonly Part[],
  before: Near
): Near => {
  const persons = parts.filter(isPerson);
  const isBent = persons[0]?.bent !== undefined;
  const levels = new Map<number, Detail>();
  for (const { scale } of persons) {
    if (!levels.has(scale)) {
      levels.set(scale, detailAt(isBent, scale * view.zoom));
    }
  }
  const box = boxAhead(view, before.box);
  const hair = 2 ** -Math.floor(Math.log2(Math.max(1, view.zoom)));
  const same =
    box === before.box &&
    hair === before.hair &&
    levels.size === before.levels.size &&
    [...levels].every(([scale, level]) => before.levels.get(scale) === level);
  return same ? before : { box, hair, levels };
};

/** The small ones far from the root are filled only where they are in view. */
export const detailOf = (part: PersonPart, { box, levels }: Near): Detail => {
  const level = levels.get(part.scale) ?? "field";
  if (part.scale === 1 || level === "field") {
    return level;
  }
  const at = rectOf(part);
  const isNear =
    box !== null &&
    at.left <= box.right &&
    at.right >= box.left &&
    at.top <= box.bottom &&
    at.bottom >= box.top;
  return isNear ? level : "field";
};
