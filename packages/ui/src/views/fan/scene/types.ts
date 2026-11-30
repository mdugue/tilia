import type { Sex } from "@tilia/core";

import type { Bounds } from "../layout";

/** Display strings of one filled slot, by Sosa number. */
export interface SlotLabel {
  given: string;
  surname: string;
  /** Full display name. */
  name: string;
  years: string;
  sex: Sex;
  /** Accessible name, e.g. "Urgroßvater: Johann Lindner, 1730–1801". */
  aria: string;
}

export interface ChartLabels {
  title: string;
  description: string;
  /** Accessible name of an empty slot that offers "add parent". */
  addParent: string;
  slots: ReadonlyMap<number, SlotLabel>;
}

interface SceneTextBase {
  id: string;
  text: string;
  fontSize: number;
  bold: boolean;
  muted: boolean;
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

export interface SceneBadge {
  x: number;
  y: number;
  text: string;
}

/** One drawable, selectable slot of a chart. */
export interface SceneNode {
  sosa: number;
  generation: number;
  personId: string | null;
  /** Set on empty slots: the person a new parent would be added to. */
  childId: string | null;
  /** Outline as SVG path data. */
  d: string;
  sex: Sex | null;
  /** Index of the pedigree-collapse group, `null` for unique ancestors. */
  implexGroup: number | null;
  badge: SceneBadge | null;
  texts: SceneText[];
  label: string;
}

/**
 * Renderer-independent description of a chart: everything is resolved to
 * path data and positioned, truncated text. The React canvas and the SVG
 * exporter both draw exactly this.
 */
export interface ChartScene {
  kind: "fan" | "pedigree";
  bounds: Bounds;
  title: string;
  description: string;
  nodes: SceneNode[];
  /** Connector lines as path data. */
  links: { id: string; d: string }[];
}

export const HATCH_VARIANTS = 4;
