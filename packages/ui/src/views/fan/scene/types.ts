import type { Sex } from "@urahn/core";

import type { CircleSize } from "../../person/circle";
import type { Bounds, Point } from "../layout/types";
import type { CircleRow } from "./circle";
import type { SceneShape } from "./shape";

/** Display strings of one filled slot, by Sosa number. */
export interface SlotLabel {
  given: string;
  /** The one name they are called by. */
  called: string;
  surname: string;
  /** Full display name. */
  name: string;
  years: string;
  sex: Sex;
  /** Who stands around them beyond the family, if anyone does. */
  circle: CircleSize | null;
  /** Whether there is a portrait to show close up. */
  hasFace: boolean;
  /** Accessible name, e.g. "Urgroßvater: Johann Lindner, 1730–1801". */
  aria: string;
}

export interface ChartLabels {
  title: string;
  description: string;
  /** Accessible name of an empty slot that offers "add parent". */
  addParent: (childId: string | null) => string;
  slots: ReadonlyMap<number, SlotLabel>;
}

interface SceneTextBase {
  id: string;
  text: string;
  fontSize: number;
  bold: boolean;
  muted: boolean;
  /** As the name in the box of a person: neither light nor bold. */
  medium?: boolean;
  /** The sex dot leads this line, as it follows the name everywhere. */
  dot?: boolean;
}

export type SceneText = SceneTextBase &
  (
    | { kind: "path"; path: string }
    | {
        kind: "plain";
        x: number;
        y: number;
        rotate: number;
        anchor: "start" | "middle" | "end";
      }
  );

/** Where the portrait goes; charts without room for one leave it out. */
export interface SceneAvatar {
  x: number;
  y: number;
  size: number;
}

/**
 * The person's circle as a short row of dots outside their card, as the
 * tree shows it under a card: centred on `x`/`y`, turned by `rotate`.
 */
export interface SceneCircle extends CircleRow {
  x: number;
  y: number;
  rotate: number;
}

export interface SceneBadge {
  x: number;
  y: number;
  text: string;
}

/** What a slot shows instead when it is large or small on screen. */
export interface SceneVariant {
  avatar: SceneAvatar | null;
  texts: SceneText[];
}

/** One drawable, selectable slot of a chart. */
export interface SceneNode {
  sosa: number;
  personId: string | null;
  /** Set on empty slots: the person a new parent would be added to. */
  childId: string | null;
  /** Outline as SVG path data. */
  d: string;
  /** The same outline as numbers: what a change of the root person moves. */
  shape: SceneShape;
  sex: Sex | null;
  /** Index of the pedigree-collapse group, `null` for unique ancestors. */
  implexGroup: number | null;
  badge: SceneBadge | null;
  circle: SceneCircle | null;
  avatar: SceneAvatar | null;
  texts: SceneText[];
  /** Worked out when it is asked for; `null` where there is no more to show. */
  closeUp: (() => SceneVariant) | null;
  /** The same for a box too small for all of its lines. */
  fromAfar: (() => SceneVariant) | null;
  /** How large its text and its lines are: 1 near the root. */
  scale: number;
  label: string;
}

/**
 * Renderer-independent description of a chart: everything is resolved to
 * path data and positioned, truncated text. The chart canvas draws exactly
 * this.
 */
export interface ChartScene {
  kind: "fan" | "pedigree";
  bounds: Bounds;
  title: string;
  description: string;
  nodes: SceneNode[];
  /** Connector lines as path data. */
  links: SceneLink[];
}

export interface SceneLink {
  id: string;
  d: string;
  /** As fine as the slot it leads to. */
  scale?: number;
  /** Pedigree: the slot the line leads to and its four corner points. */
  toSosa?: number;
  points?: Point[];
}

export const HATCH_VARIANTS = 4;
