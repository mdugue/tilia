import type { Everyone } from "../../everyone/layout";
import { nearnessOf } from "../../everyone/near";
import { PERSON_BOX } from "../../family/person-size";
import type { ArcShape } from "../../fan/scene/shape";
import type { Point } from "../glide";
import { AS_IS } from "./outline";
import type { Seen } from "./outline";
import { personKey } from "./types";

/*
 * How somebody stands in a picture: a box with a face at its left, only that
 * face (a dot is a very small one), or a bent card.
 */

export interface Stand extends Point {
  /** Of a box at full scale, where the picture draws one. */
  height: number;
  width: number;
  scale: number;
  /** Only the face of the box is to be seen. */
  face?: boolean;
  /** The bent card, in the units of its own picture. */
  arc?: ArcShape;
  /** Where that picture lies in this one. */
  seen: Seen;
}

/** The face in the box: its size, and its middle from the box's middle. */
export const FACE_SIZE = 32;
const FACE_LEFT = 10;
export const FACE_AT = FACE_LEFT + FACE_SIZE / 2 - PERSON_BOX.width / 2;

/** The box somebody would have whose face stands here. */
export const boxAround = (
  { x, y }: Point,
  /** How large the face is, in units of the picture. */
  size: number
): Stand => {
  const scale = size / FACE_SIZE;
  return {
    ...PERSON_BOX,
    face: true,
    scale,
    seen: AS_IS,
    x: x - FACE_AT * scale,
    y,
  };
};

/** The size of a dot or a face, in pixels: `--face` in styles.css. */
export const faceIn = (room: number): number =>
  Math.max(2, Math.min(0.92 * room, 28 + 0.4 * Math.max(0, room - 50), 42));

/** The gap to the next box, in pixels: `--wide-box` in styles.css. */
const BESIDE = 10;

export const standsInCrowd = (
  { dots, person: { next, width } }: Everyone,
  zoom: number
): Map<string, Stand> => {
  const room = zoom * next;
  const isBox = nearnessOf(room) === "box";
  const wide = Math.min(zoom * width - BESIDE, PERSON_BOX.width);
  const size = faceIn(room) / zoom;
  return new Map(
    dots.map(({ personId, x, y }) => [
      personKey(personId),
      isBox
        ? {
            height: PERSON_BOX.height,
            scale: 1 / zoom,
            seen: AS_IS,
            width: wide,
            x,
            y,
          }
        : boxAround({ x, y }, size),
    ])
  );
};
