import type { Sex } from "@urahn/core";

import type { CircleSize } from "../../person/circle";
import type { Bounds } from "../layout/types";
import type { CircleRow } from "./circle";
import type { ArcShape } from "./shape";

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

/** What a slot shows of its person: close up more, in smaller letters. */
export interface SlotContent {
  avatar: SceneAvatar | null;
  texts: SceneText[];
}

/** A bent card of the fan: what a person's box is in the other trees. */
export interface BentSlot extends SlotContent {
  /** Outline as SVG path data. */
  d: string;
  /** The same outline as numbers: what a motion bends. */
  shape: ArcShape;
  sex: Sex | null;
  /** Index of the pedigree-collapse group, `null` for unique ancestors. */
  implexGroup: number | null;
  badge: SceneBadge | null;
  circle: SceneCircle | null;
  /** Worked out when it is asked for; none on an empty place. */
  closeUp: (() => SlotContent) | null;
  /** The one name they are called by, large. */
  fromAfar: (() => SlotContent) | null;
}

/** A slot of the fan: a person, or a place for a parent. */
export interface SceneNode {
  sosa: number;
  personId: string | null;
  /** Set on empty slots: the person a new parent would be added to. */
  childId: string | null;
  slot: BentSlot;
  /** The box around it, in canvas units. */
  box: Bounds;
  label: string;
}

/** Renderer-independent description of a fan, positioned and truncated. */
export interface FanScene {
  bounds: Bounds;
  nodes: SceneNode[];
  /** Ring stretches without a slot, as path data. */
  guides: SceneGuide[];
}

export interface SceneGuide {
  id: string;
  d: string;
}

export const HATCH_VARIANTS = 4;
