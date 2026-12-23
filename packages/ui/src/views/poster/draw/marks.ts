import type { Pick } from "../pick";

/*
 * What a poster is drawn with: a few shapes, texts and pictures in groups,
 * in millimetres. The drawings (`*-art.tsx`) give a tree of these, and it is
 * the one template for everything a poster becomes: the painter's list
 * (`scene.ts`), the text of an SVG file and the shapes on a page to print
 * (`svg.ts`). What is not listed here a drawing cannot use, so nothing
 * looks right on screen and is missing in the file, or the other way round.
 */

/** How a mark looks. A group's look holds for all in it that say nothing else. */
export interface Look {
  dominantBaseline?: "central";
  fill?: string;
  fillOpacity?: number;
  fontFamily?: string;
  /** "normal" keeps the app's own letter alternates off. */
  fontFeatureSettings?: "normal";
  /** In millimetres, or as a share of the text around it. */
  fontSize?: number | `${number}em`;
  fontStyle?: "italic" | "normal";
  fontVariantCaps?: "all-small-caps";
  fontVariantNumeric?: "oldstyle-nums proportional-nums";
  fontWeight?: number;
  letterSpacing?: number;
  /** Of a mark with all in it: those of groups in each other multiply. */
  opacity?: number;
  /** The line under the fill, so that it stands around letters. */
  paintOrder?: "stroke";
  /** What a press lands on it stands for. */
  pick?: Pick;
  /** `none` lets a press through; `all` takes one where nothing is seen. */
  pointerEvents?: "all" | "none";
  stroke?: string;
  strokeDasharray?: string;
  strokeLinecap?: "round";
  strokeLinejoin?: "round";
  strokeOpacity?: number;
  strokeWidth?: number;
  textAnchor?: "end" | "middle" | "start";
  /** `translate`, `scale` and `rotate`, one after the other. */
  transform?: string;
}

/** A mark cut to the outline of another. */
interface Cut extends Look {
  clip?: Mark | null;
}

/** Where a text begins, ends or has its middle (`textAnchor`), and how far on from there. */
interface Placed extends Look {
  x?: number;
  y?: number;
  dx?: number;
  dy?: number;
}

/** What each mark is told. */
export interface MarkProps {
  g: Look;
  path: Cut & { d: string };
  rect: Cut & {
    height: number;
    rx?: number;
    width: number;
    x?: number;
    y?: number;
  };
  circle: Cut & { cx: number; cy: number; r: number };
  line: Look & { x1: number; x2: number; y1: number; y2: number };
  image: Cut & {
    height: number;
    href: string;
    /** Stretched to its box, or filling it and cut about its middle. */
    preserveAspectRatio: "none" | "xMidYMid slice";
    width: number;
    x: number;
    y: number;
  };
  /** `along`: set on a path, around the path's middle. */
  text: Placed & { along?: string };
  /** A part of a text. */
  tspan: Placed;
}

export type MarkTag = keyof MarkProps;

/** A mark of one of these kinds, with those in it. */
export type MarkOf<Tag extends MarkTag> = {
  [Each in Tag]: {
    tag: Each;
    props: MarkProps[Each];
    children: readonly (Mark | string)[];
  };
}[Tag];

export type Mark = MarkOf<MarkTag>;
