import type { CanvasRect } from "@ui-sdk/core";
import type { Sex } from "@urahn/core";
import type { ReactNode } from "react";

import type { OpeningZoom } from "../../../components/canvas/placement";
import type { TreeForm } from "../../../state/router";
import type { Everyone } from "../../everyone/layout";
import type { BentSlot } from "../../fan/scene/types";
import type { ChildEdge } from "../../graph/model/types";
import type { CircleSize } from "../../person/circle";
import type { Point } from "../glide";

/*
 * What every tree is before it is drawn (ADR 021): persons at their places,
 * the lines between them, and a few things that belong to one arrangement
 * only. Relatives, ancestors, fan, Umfeld and everybody each make such a
 * picture out of the snapshot; `TreeCanvas` draws all of them, and moves one
 * into the next.
 */

export type PictureKind = TreeForm;

/** Something at its place: its middle, in canvas units. */
export interface Placed extends Point {
  /**
   * The same in every picture, so what two of them show is one thing that
   * goes from here to there: `p:<person>`, `u:<family>`, `s:…`.
   */
  key: string;
  /** Its size at full scale. */
  height: number;
  width: number;
  /** 1 near the root; the many far away are smaller. */
  scale: number;
  /** Comes once the others have arrived: the outer rings of an Umfeld. */
  later?: boolean;
}

/** Somebody who is among the ancestors more than once. */
export interface Repeated {
  /** The badge where the lines meet; `null` further out. */
  badge: string | null;
  group: number;
}

export interface PersonPart extends Placed {
  kind: "person";
  personId: string;
  /** Read out: the name and what the picture says of them. */
  label: string;
  name: string;
  sex: Sex;
  /** The line under the name: their dates, or what they are to somebody. */
  facts: string;
  isRoot: boolean;
  /** The bent card of the fan; a box everywhere else. */
  bent?: BentSlot;
  /** Who stands around them beyond the family, where the picture says so. */
  circle?: CircleSize;
  /** What hangs on the box: the handles of its branches. */
  handles?: ReactNode;
  /** Their Kekulé number, in the pictures that count. */
  number?: number;
  repeated?: Repeated;
}

/** A union, an empty place, a name: drawn by the arrangement it belongs to. */
export interface OtherPart extends Placed {
  kind: "other";
  /** Whom it goes along with where it is new, such as the partners. */
  rides?: readonly string[];
  /** Bent like a card of the fan: only its outline can be pressed. */
  isBent?: boolean;
  view: ReactNode;
}

export type Part = OtherPart | PersonPart;

export interface TreeLine {
  id: string;
  points: Point[];
  /** The keys of the parts it joins: it stays with them on their way. */
  from: string;
  to: string;
  /** As fine as the box it leads to. */
  scale?: number;
  /** Set where a child is not a biological one: dashed, and says so. */
  relation?: ChildEdge | null;
  /** Leads to an empty place: nothing is joined yet. */
  pending?: boolean;
  /** Out at the side of a box, from its middle: under the box it is left out. */
  beside?: boolean;
}

/** How the canvas shows it. */
export interface PictureView {
  bounds: CanvasRect;
  home?: CanvasRect;
  near?: CanvasRect;
  homeLabel?: string;
  label: string;
  description?: string;
  fitMaxZoom: number;
  /** How small it may be to open whole, and how close it opens else. */
  opening?: OpeningZoom;
  minZoom?: number;
  maxZoom: number;
  startsWhole?: boolean;
  itemMove?: (event: KeyboardEvent, from: string) => string | undefined;
}

export interface TreePicture {
  kind: PictureKind;
  /** The person it is built around. */
  rootId: string | null;
  editing: boolean;
  view: PictureView;
  parts: Part[];
  lines: TreeLine[];
  /** The lines to mark while this part is pointed at. */
  trail: (key: string) => ReadonlySet<string>;
  /** What the pointed part says beyond its person. */
  noteOf?: (key: string) => string | null;
  /** Everybody at once: dots from afar, who is near as a face or a box. */
  crowd?: Everyone;
  /** Drawn under the parts, and over them. */
  under?: ReactNode;
  over?: ReactNode;
  /** Legend and minimap: they stay put while the picture moves. */
  chrome?: ReactNode;
  /** What this arrangement lets the viewer choose ("Ansicht"). */
  options?: ReactNode;
}

export const personKey = (personId: string): string => `p:${personId}`;

export const isPerson = (part: Part): part is PersonPart =>
  part.kind === "person";

/** The box of a part in canvas units; that of a dot has no size. */
export const rectOf = ({
  height = 0,
  scale = 1,
  width = 0,
  x,
  y,
}: Partial<Placed> & Point): CanvasRect => ({
  bottom: y + (height * scale) / 2,
  left: x - (width * scale) / 2,
  right: x + (width * scale) / 2,
  top: y - (height * scale) / 2,
});
