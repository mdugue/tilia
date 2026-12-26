import type { Everyone } from "../../everyone/layout";
import { boxScale, seenDetail } from "../../everyone/near";
import { PERSON_BOX } from "../../family/person-size";
import type { ArcShape } from "../../fan/scene/shape";
import type { Point } from "../glide";
import { AS_IS } from "./outline";
import type { Seen } from "./outline";
import { personKey } from "./types";

/*
 * How somebody stands in a picture: a box with a face at its left, a dot (all
 * that is left of the box is the round of that face), or a bent card.
 */

export interface Stand extends Point {
  /** Of a box at full scale, where the picture draws one. */
  height: number;
  width: number;
  scale: number;
  /** From afar: a dot in the middle of the box, as high as it. */
  dot?: boolean;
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

/** No dot is larger than the box that takes its place, in pixels. */
const LARGEST_DOT = 15;

/** The size of a dot, in pixels: `--dot` in styles.css. */
export const dotSize = (room: number): number =>
  Math.max(2, Math.min(0.92 * room, LARGEST_DOT));

export const standsInCrowd = (
  crowd: Everyone,
  zoom: number
): Map<string, Stand> => {
  const { dots, person } = crowd;
  const isBox = seenDetail(crowd, zoom) !== "field";
  const scale = boxScale(crowd);
  const size = dotSize(zoom * person.width) / zoom;
  return new Map(
    dots.map(({ personId, x, y }) => [
      personKey(personId),
      isBox
        ? { ...PERSON_BOX, scale, seen: AS_IS, x, y }
        : boxAround({ x, y }, size),
    ])
  );
};
