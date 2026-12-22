import { withOldFigures } from "../fonts";
import { pickFromMarks } from "../pick";
import type { Pick } from "../pick";
import { pathBox } from "./bounds";
import type { MarkupNode } from "./markup";
import { boxUnder, IDENTITY, matrixOf, multiply } from "./matrix";
import type { Box, Matrix } from "./matrix";
import { trackOf } from "./track";

/*
 * A drawing as a list of things to paint, in order: every shape with the
 * colours and the place its groups gave it, every text set letter by
 * letter where it runs on a curve. Made once from the drawing's SVG; a
 * canvas then paints the list for any part of the sheet at any size.
 */

export interface ShapePaint {
  fill: string | null;
  fillAlpha: number;
  stroke: string | null;
  strokeAlpha: number;
  lineWidth: number;
  cap: string;
  join: string;
  dash: readonly number[] | null;
  /** The line under the fill (`paint-order: stroke`). */
  strokeFirst: boolean;
}

/** The outline an element is cut to, by its own `clip-path`; a group's is not read. */
interface Clip {
  d: string;
}

export interface ShapeOp {
  kind: "shape";
  d: string;
  matrix: Matrix;
  box: Box;
  paint: ShapePaint;
  clip: Clip | null;
}

export interface TextFace {
  /** As a canvas takes it: "italic 600 3.2px Family". */
  font: string;
  /** In the drawing's units. */
  size: number;
  caps: boolean;
  spacing: number;
}

export interface TextRun extends TextFace {
  text: string;
  x: number;
  y: number;
  fill: string;
  alpha: number;
}

export interface TextOp {
  kind: "text";
  matrix: Matrix;
  box: Box;
  /** Set on its middle (`dominant-baseline: central`), not on its line. */
  middle: boolean;
  /** The largest size in it: text too small to read is left out. */
  size: number;
  runs: readonly TextRun[];
  /** A line around the letters, under them. */
  halo: { colour: string; width: number; join: string } | null;
}

export interface Glyph {
  text: string;
  x: number;
  y: number;
  angle: number;
  /** Half its width: it is set around its place. */
  half: number;
}

export interface GlyphOp extends TextFace {
  kind: "glyphs";
  matrix: Matrix;
  box: Box;
  middle: boolean;
  fill: string;
  alpha: number;
  glyphs: readonly Glyph[];
}

export interface ImageOp {
  kind: "image";
  matrix: Matrix;
  box: Box;
  href: string;
  x: number;
  y: number;
  width: number;
  height: number;
  /** Fills its box and is cut (`slice`), or is stretched to it. */
  slice: boolean;
  clip: Clip | null;
  alpha: number;
}

export type Op = ShapeOp | TextOp | GlyphOp | ImageOp;

/** A shape a press can land on, and what it stands for. */
export interface PickArea {
  d: string;
  matrix: Matrix;
  box: Box;
  pick: Pick;
}

export interface Scene {
  ops: readonly Op[];
  picks: readonly PickArea[];
  /** The pictures the drawing shows. */
  hrefs: readonly string[];
}

/** How wide `text` is in a face, in the drawing's units. */
export type MeasureText = (face: TextFace, text: string) => number;

interface State {
  matrix: Matrix;
  fill: string;
  stroke: string;
  strokeWidth: number;
  opacity: number;
  fillOpacity: number;
  strokeOpacity: number;
  family: string;
  size: number;
  weight: string;
  slant: string;
  anchor: string;
  baseline: string;
  cap: string;
  join: string;
  dash: string;
  paintOrder: string;
  spacing: number;
  caps: boolean;
  /** Old-style figures, as in a printed book. */
  oldFigures: boolean;
  events: string;
  pick: Pick | null;
}

const START: State = {
  anchor: "start",
  baseline: "auto",
  cap: "butt",
  caps: false,
  dash: "none",
  events: "auto",
  family: "sans-serif",
  fill: "#000",
  fillOpacity: 1,
  join: "miter",
  matrix: IDENTITY,
  oldFigures: false,
  opacity: 1,
  paintOrder: "normal",
  pick: null,
  size: 16,
  slant: "normal",
  spacing: 0,
  stroke: "none",
  strokeOpacity: 1,
  strokeWidth: 1,
  weight: "400",
};

/** What an attribute changes for an element and all inside it. */
const INHERITED: Readonly<
  Record<string, (state: State, value: string) => void>
> = {
  "dominant-baseline": (state, value) => {
    state.baseline = value;
  },
  fill: (state, value) => {
    state.fill = value;
  },
  "fill-opacity": (state, value) => {
    state.fillOpacity = Number(value);
  },
  "font-family": (state, value) => {
    state.family = value;
  },
  "font-size": (state, value) => {
    state.size = value.endsWith("em")
      ? state.size * leading(value)
      : leading(value);
  },
  "font-style": (state, value) => {
    state.slant = value;
  },
  "font-variant-caps": (state, value) => {
    state.caps = value === "all-small-caps";
  },
  "font-variant-numeric": (state, value) => {
    state.oldFigures = value.includes("oldstyle-nums");
  },
  "font-weight": (state, value) => {
    state.weight = value;
  },
  "letter-spacing": (state, value) => {
    state.spacing = value.endsWith("em")
      ? state.size * leading(value)
      : leading(value) || 0;
  },
  opacity: (state, value) => {
    state.opacity *= Number(value);
  },
  "paint-order": (state, value) => {
    state.paintOrder = value;
  },
  "pointer-events": (state, value) => {
    state.events = value;
  },
  stroke: (state, value) => {
    state.stroke = value;
  },
  "stroke-dasharray": (state, value) => {
    state.dash = value;
  },
  "stroke-linecap": (state, value) => {
    state.cap = value;
  },
  "stroke-linejoin": (state, value) => {
    state.join = value;
  },
  "stroke-opacity": (state, value) => {
    state.strokeOpacity = Number(value);
  },
  "stroke-width": (state, value) => {
    state.strokeWidth = leading(value);
  },
  "text-anchor": (state, value) => {
    state.anchor = value;
  },
  transform: (state, value) => {
    state.matrix = multiply(state.matrix, matrixOf(value));
  },
};

/** `style="a:b;c:d"` as attributes. */
const declared = (style: string | undefined): [string, string][] =>
  style
    ? style
        .split(";")
        .map((part) => part.split(":"))
        .flatMap(([name, value]) =>
          name && value ? [[name.trim(), value.trim()] as [string, string]] : []
        )
    : [];

const stateOf = (parent: State, attrs: MarkupNode["attrs"]): State => {
  const state = { ...parent };
  // The size first: lengths in `em` are measured in it.
  const all = [...Object.entries(attrs), ...declared(attrs.style)];
  for (const [name, value] of all) {
    if (name === "font-size") {
      INHERITED[name]?.(state, value);
    }
  }
  for (const [name, value] of all) {
    if (name !== "font-size") {
      INHERITED[name]?.(state, value);
    }
  }
  if (attrs["data-pick"]) {
    state.pick = pickFromMarks({
      group: attrs["data-group"],
      named: attrs["data-named"],
      person: attrs["data-person"],
      pick: attrs["data-pick"],
    });
  }
  return state;
};

const LEADING = /^\s*-?(?:\d+\.?\d*|\.\d+)(?:e[-+]?\d+)?/iu;

/** The number a length starts with: 0.85 of "0.85em", 50 of "50%". */
const leading = (value: string): number =>
  Number(LEADING.exec(value)?.[0] ?? Number.NaN);

const number = (value: string | undefined): number =>
  value === undefined ? 0 : leading(value) || 0;

const rectPath = (
  x: number,
  y: number,
  width: number,
  height: number,
  corner = 0
): string => {
  const r = Math.min(corner, width / 2, height / 2);
  if (r <= 0) {
    return `M${x},${y}h${width}v${height}h${-width}Z`;
  }
  const turn = `a${r},${r} 0 0 1`;
  return `M${x + r},${y}h${width - 2 * r}${turn} ${r},${r}v${height - 2 * r}${turn} ${-r},${r}h${2 * r - width}${turn} ${-r},${-r}v${2 * r - height}${turn} ${r},${-r}Z`;
};

const circlePath = (cx: number, cy: number, r: number): string =>
  `M${cx - r},${cy}a${r},${r} 0 1 0 ${2 * r},0a${r},${r} 0 1 0 ${-2 * r},0Z`;

/** The outline of a shape element as a path; "" for none. */
const outlineOf = ({ tag, attrs }: MarkupNode): string => {
  switch (tag) {
    case "path": {
      return attrs.d ?? "";
    }
    case "rect": {
      return rectPath(
        number(attrs.x),
        number(attrs.y),
        number(attrs.width),
        number(attrs.height),
        number(attrs.rx)
      );
    }
    case "circle": {
      return circlePath(number(attrs.cx), number(attrs.cy), number(attrs.r));
    }
    case "line": {
      return `M${number(attrs.x1)},${number(attrs.y1)}L${number(attrs.x2)},${number(attrs.y2)}`;
    }
    default: {
      return "";
    }
  }
};

const SHAPES: ReadonlySet<string> = new Set(["path", "rect", "circle", "line"]);
/** What is not drawn where it stands. */
const UNDRAWN: ReadonlySet<string> = new Set([
  "defs",
  "clipPath",
  "title",
  "desc",
  "style",
]);

const DASH_GAP = /[\s,]+/u;

const paintOf = (state: State): ShapePaint => {
  const stroked = state.stroke !== "none" && state.strokeWidth > 0;
  return {
    cap: state.cap,
    dash:
      state.dash === "none"
        ? null
        : state.dash.split(DASH_GAP).map(Number).filter(Number.isFinite),
    fill: state.fill === "none" ? null : state.fill,
    fillAlpha: state.opacity * state.fillOpacity,
    join: state.join,
    lineWidth: state.strokeWidth,
    stroke: stroked ? state.stroke : null,
    strokeAlpha: state.opacity * state.strokeOpacity,
    strokeFirst: state.paintOrder.startsWith("stroke"),
  };
};

const padded = (box: Box, by: number): Box => ({
  bottom: box.bottom + by,
  left: box.left - by,
  right: box.right + by,
  top: box.top - by,
});

const faceOf = (state: State): TextFace => ({
  caps: state.caps,
  font: `${state.slant} ${state.weight} ${state.size}px ${state.oldFigures ? withOldFigures(state.family) : state.family}`,
  size: state.size,
  spacing: state.spacing,
});

/** A piece of a text in one face, and where its element says it stands. */
interface Piece {
  text: string;
  state: State;
  x?: number;
  y?: number;
  dx: number;
  dy: number;
}

const SPACES = /\s+/gu;

const optional = (value: string | undefined): number | undefined =>
  value === undefined ? undefined : leading(value);

interface Building {
  ops: Op[];
  picks: PickArea[];
  hrefs: Set<string>;
  ids: Map<string, MarkupNode>;
  measure: MeasureText;
}

const anchorShift = (anchor: string, width: number): number => {
  if (anchor === "middle") {
    return -width / 2;
  }
  return anchor === "end" ? -width : 0;
};

/** The text of a `textPath` as letters along its line. */
const glyphsAlong = (
  node: MarkupNode,
  parent: State,
  building: Building
): void => {
  const state = stateOf(parent, node.attrs);
  const text = node.children
    .filter((child) => typeof child === "string")
    .join("")
    .replaceAll(SPACES, " ");
  const line = building.ids.get((node.attrs.href ?? "").slice(1));
  const track = line ? trackOf(line.attrs.d ?? "") : null;
  if (!(track && text)) {
    return;
  }
  const face = faceOf(state);
  const offset = node.attrs.startOffset ?? "0";
  const from =
    (offset.endsWith("%")
      ? (track.length * leading(offset)) / 100
      : leading(offset)) +
    anchorShift(state.anchor, building.measure(face, text));
  const glyphs: Glyph[] = [];
  const box: Box = {
    bottom: Number.NEGATIVE_INFINITY,
    left: Number.POSITIVE_INFINITY,
    right: Number.NEGATIVE_INFINITY,
    top: Number.POSITIVE_INFINITY,
  };
  let before = "";
  let done = 0;
  for (const letter of text) {
    before += letter;
    // Measured with what stands before it, so pairs keep their kerning.
    const end = building.measure(face, before);
    const half = (end - done) / 2;
    const { x, y, angle } = track.at(from + done + half);
    done = end;
    if (letter !== " ") {
      glyphs.push({ angle, half, text: letter, x, y });
      box.left = Math.min(box.left, x);
      box.right = Math.max(box.right, x);
      box.top = Math.min(box.top, y);
      box.bottom = Math.max(box.bottom, y);
    }
  }
  if (glyphs.length === 0) {
    return;
  }
  building.ops.push({
    ...face,
    alpha: state.opacity * state.fillOpacity,
    box: boxUnder(state.matrix, padded(box, state.size)),
    fill: state.fill,
    glyphs,
    kind: "glyphs",
    matrix: state.matrix,
    middle: state.baseline === "central" || state.baseline === "middle",
  });
};

/** The pieces of a text element, in reading order. */
const piecesOf = (
  node: MarkupNode,
  state: State,
  building: Building,
  into: Piece[]
): void => {
  let first = true;
  for (const child of node.children) {
    if (typeof child === "string") {
      const text = child.replaceAll(SPACES, " ");
      if (text) {
        into.push({
          dx: first ? number(node.attrs.dx) : 0,
          dy: first ? number(node.attrs.dy) : 0,
          state,
          text,
          x: first ? optional(node.attrs.x) : undefined,
          y: first ? optional(node.attrs.y) : undefined,
        });
        first = false;
      }
    } else if (child.tag === "textPath") {
      glyphsAlong(child, state, building);
    } else if (child.tag === "tspan") {
      const start = into.length;
      piecesOf(child, stateOf(state, child.attrs), building, into);
      const opened = into[start];
      // Where this element stands holds for a span that opens it.
      if (first && opened) {
        opened.x ??= optional(node.attrs.x);
        opened.y ??= optional(node.attrs.y);
        opened.dx += number(node.attrs.dx);
        opened.dy += number(node.attrs.dy);
      }
      first &&= into.length === start;
    }
  }
};

/** Runs that stand in one line from one place: `text-anchor` moves them together. */
const settled = (chunk: TextRun[], anchor: string, end: number): TextRun[] => {
  const [head] = chunk;
  if (!head) {
    return [];
  }
  const shift = anchorShift(anchor, end - head.x);
  return shift === 0
    ? chunk
    : chunk.map((run) => ({ ...run, x: run.x + shift }));
};

const runsOf = (pieces: readonly Piece[], measure: MeasureText): TextRun[] => {
  const runs: TextRun[] = [];
  let chunk: TextRun[] = [];
  let anchor = "start";
  let x = 0;
  let y = 0;
  for (const piece of pieces) {
    if (piece.x !== undefined || piece.y !== undefined || chunk.length === 0) {
      runs.push(...settled(chunk, anchor, x));
      chunk = [];
      ({ anchor } = piece.state);
      x = piece.x ?? x;
      y = piece.y ?? y;
    }
    x += piece.dx;
    y += piece.dy;
    const face = faceOf(piece.state);
    chunk.push({
      ...face,
      alpha: piece.state.opacity * piece.state.fillOpacity,
      fill: piece.state.fill,
      text: piece.text,
      x,
      y,
    });
    x += measure(face, piece.text);
  }
  runs.push(...settled(chunk, anchor, x));
  return runs;
};

const textInto = (
  node: MarkupNode,
  parent: State,
  building: Building
): void => {
  const state = stateOf(parent, node.attrs);
  const pieces: Piece[] = [];
  piecesOf(node, state, building, pieces);
  const runs = runsOf(pieces, building.measure);
  if (runs.length === 0) {
    return;
  }
  let size = 0;
  const around: Box = {
    bottom: Number.NEGATIVE_INFINITY,
    left: Number.POSITIVE_INFINITY,
    right: Number.NEGATIVE_INFINITY,
    top: Number.POSITIVE_INFINITY,
  };
  for (const run of runs) {
    size = Math.max(size, run.size);
    around.left = Math.min(around.left, run.x);
    around.right = Math.max(
      around.right,
      run.x + building.measure(run, run.text)
    );
    around.top = Math.min(around.top, run.y - run.size);
    around.bottom = Math.max(around.bottom, run.y + run.size);
  }
  const box = boxUnder(state.matrix, around);
  building.ops.push({
    box,
    halo:
      state.stroke === "none"
        ? null
        : { colour: state.stroke, join: state.join, width: state.strokeWidth },
    kind: "text",
    matrix: state.matrix,
    middle: state.baseline === "central" || state.baseline === "middle",
    runs,
    size,
  });
  if (state.pick && state.events !== "none") {
    building.picks.push({
      box,
      d: rectPath(
        around.left,
        around.top,
        around.right - around.left,
        around.bottom - around.top
      ),
      matrix: state.matrix,
      pick: state.pick,
    });
  }
};

const CLIP_URL = /url\(#(?<id>[^)]+)\)/u;

const clipOf = ({ attrs }: MarkupNode, { ids }: Building): Clip | null => {
  const id = CLIP_URL.exec(attrs["clip-path"] ?? "")?.groups?.id;
  const shape = id
    ? ids.get(id)?.children.find((child) => typeof child === "object")
    : undefined;
  const d = shape ? outlineOf(shape) : "";
  return d ? { d } : null;
};

const shapeInto = (
  node: MarkupNode,
  parent: State,
  building: Building
): void => {
  const state = stateOf(parent, node.attrs);
  const d = outlineOf(node);
  const around = d ? pathBox(d) : null;
  if (!around) {
    return;
  }
  const paint = paintOf(state);
  const box = boxUnder(
    state.matrix,
    padded(around, paint.stroke ? paint.lineWidth / 2 : 0)
  );
  if (paint.fill || paint.stroke) {
    building.ops.push({
      box,
      clip: clipOf(node, building),
      d,
      kind: "shape",
      matrix: state.matrix,
      paint,
    });
  }
  // A shape without colour is pressed only where it says so.
  const pressed = paint.fill ? state.events !== "none" : state.events === "all";
  if (state.pick && pressed) {
    building.picks.push({ box, d, matrix: state.matrix, pick: state.pick });
  }
};

const imageInto = (
  node: MarkupNode,
  parent: State,
  building: Building
): void => {
  const state = stateOf(parent, node.attrs);
  const { attrs } = node;
  const href = attrs.href ?? "";
  const width = number(attrs.width);
  const height = number(attrs.height);
  if (!(href && width > 0 && height > 0)) {
    return;
  }
  const x = number(attrs.x);
  const y = number(attrs.y);
  building.hrefs.add(href);
  building.ops.push({
    alpha: state.opacity,
    box: boxUnder(state.matrix, {
      bottom: y + height,
      left: x,
      right: x + width,
      top: y,
    }),
    clip: clipOf(node, building),
    height,
    href,
    kind: "image",
    matrix: state.matrix,
    slice: (attrs.preserveAspectRatio ?? "").includes("slice"),
    width,
    x,
    y,
  });
};

const into = (node: MarkupNode, state: State, building: Building): void => {
  if (UNDRAWN.has(node.tag)) {
    return;
  }
  if (node.tag === "text") {
    textInto(node, state, building);
  } else if (node.tag === "image") {
    imageInto(node, state, building);
  } else if (SHAPES.has(node.tag)) {
    shapeInto(node, state, building);
  } else {
    const inside = stateOf(state, node.attrs);
    for (const child of node.children) {
      if (typeof child === "object") {
        into(child, inside, building);
      }
    }
  }
};

const idsInto = (node: MarkupNode, ids: Map<string, MarkupNode>): void => {
  if (node.attrs.id) {
    ids.set(node.attrs.id, node);
  }
  for (const child of node.children) {
    if (typeof child === "object") {
      idsInto(child, ids);
    }
  }
};

/** The drawing `root` (an `svg` element) as a list to paint. */
export const sceneOf = (root: MarkupNode, measure: MeasureText): Scene => {
  const building: Building = {
    hrefs: new Set(),
    ids: new Map(),
    measure,
    ops: [],
    picks: [],
  };
  idsInto(root, building.ids);
  // The root's own attributes size the picture; they do not move it.
  for (const child of root.children) {
    if (typeof child === "object") {
      into(child, START, building);
    }
  }
  return {
    hrefs: [...building.hrefs],
    ops: building.ops,
    picks: building.picks,
  };
};
