import { withOldFigures } from "../fonts";
import type { Pick } from "../pick";
import { pathBox } from "./bounds";
import type { Look, Mark, MarkOf } from "./marks";
import { boxUnder, IDENTITY, matrixOf, multiply } from "./matrix";
import type { Box, Matrix } from "./matrix";
import { trackOf } from "./track";

/*
 * A drawing as a list of things to paint, in order: every shape with the
 * colours and the place its groups gave it, every text set letter by
 * letter where it runs on a curve. Made once from the drawing's marks; a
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

/** The outline a mark is cut to. */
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
  /** Set on its middle (`dominantBaseline`), not on its line. */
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

/** The look a mark has, all told: its own and that of the groups around it. */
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
  weight: number;
  slant: string;
  anchor: NonNullable<Look["textAnchor"]>;
  middle: boolean;
  cap: string;
  join: string;
  dash: string | null;
  strokeFirst: boolean;
  spacing: number;
  caps: boolean;
  /** Old-style figures, as in a printed book. */
  oldFigures: boolean;
  events: "all" | "none" | "auto";
  pick: Pick | null;
}

const START: State = {
  anchor: "start",
  cap: "butt",
  caps: false,
  dash: null,
  events: "auto",
  family: "sans-serif",
  fill: "#000",
  fillOpacity: 1,
  join: "miter",
  matrix: IDENTITY,
  middle: false,
  oldFigures: false,
  opacity: 1,
  pick: null,
  size: 16,
  slant: "normal",
  spacing: 0,
  stroke: "none",
  strokeFirst: false,
  strokeOpacity: 1,
  strokeWidth: 1,
  weight: 400,
};

const EM = "em";

const sizeIn = (parent: State, size: Look["fontSize"]): number =>
  typeof size === "string"
    ? parent.size * Number(size.slice(0, -EM.length))
    : (size ?? parent.size);

/** The lines of a mark. */
const lineOf = (parent: State, look: Look) => ({
  cap: look.strokeLinecap ?? parent.cap,
  dash: look.strokeDasharray ?? parent.dash,
  join: look.strokeLinejoin ?? parent.join,
  stroke: look.stroke ?? parent.stroke,
  strokeFirst: look.paintOrder ? true : parent.strokeFirst,
  strokeOpacity: look.strokeOpacity ?? parent.strokeOpacity,
  strokeWidth: look.strokeWidth ?? parent.strokeWidth,
});

/** The letters of a mark. */
const lettersOf = (parent: State, look: Look) => ({
  anchor: look.textAnchor ?? parent.anchor,
  caps: look.fontVariantCaps ? true : parent.caps,
  family: look.fontFamily ?? parent.family,
  middle: look.dominantBaseline ? true : parent.middle,
  oldFigures: look.fontVariantNumeric ? true : parent.oldFigures,
  size: sizeIn(parent, look.fontSize),
  slant: look.fontStyle ?? parent.slant,
  spacing: look.letterSpacing ?? parent.spacing,
  weight: look.fontWeight ?? parent.weight,
});

const stateOf = (parent: State, look: Look): State => ({
  ...lineOf(parent, look),
  ...lettersOf(parent, look),
  events: look.pointerEvents ?? parent.events,
  fill: look.fill ?? parent.fill,
  fillOpacity: look.fillOpacity ?? parent.fillOpacity,
  matrix: look.transform
    ? multiply(parent.matrix, matrixOf(look.transform))
    : parent.matrix,
  opacity: parent.opacity * (look.opacity ?? 1),
  pick: look.pick ?? parent.pick,
});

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

type ShapeMark = MarkOf<"circle" | "line" | "path" | "rect">;

/** The outline of a shape as a path. */
const outlineOf = (mark: ShapeMark): string => {
  if (mark.tag === "rect") {
    const { height, rx, width, x = 0, y = 0 } = mark.props;
    return rectPath(x, y, width, height, rx);
  }
  if (mark.tag === "circle") {
    const { cx, cy, r } = mark.props;
    return circlePath(cx, cy, r);
  }
  if (mark.tag === "line") {
    const { x1, x2, y1, y2 } = mark.props;
    return `M${x1},${y1}L${x2},${y2}`;
  }
  return mark.props.d;
};

const isShape = (mark: Mark): mark is ShapeMark =>
  mark.tag === "path" ||
  mark.tag === "rect" ||
  mark.tag === "circle" ||
  mark.tag === "line";

const DASH_GAP = /[\s,]+/u;

const paintOf = (state: State): ShapePaint => {
  const stroked = state.stroke !== "none" && state.strokeWidth > 0;
  return {
    cap: state.cap,
    dash:
      state.dash === null
        ? null
        : state.dash.split(DASH_GAP).map(Number).filter(Number.isFinite),
    fill: state.fill === "none" ? null : state.fill,
    fillAlpha: state.opacity * state.fillOpacity,
    join: state.join,
    lineWidth: state.strokeWidth,
    stroke: stroked ? state.stroke : null,
    strokeAlpha: state.opacity * state.strokeOpacity,
    strokeFirst: state.strokeFirst,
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

interface Building {
  ops: Op[];
  picks: PickArea[];
  hrefs: Set<string>;
  measure: MeasureText;
}

const anchorShift = (anchor: State["anchor"], width: number): number => {
  if (anchor === "middle") {
    return -width / 2;
  }
  return anchor === "end" ? -width : 0;
};

/** A text as letters along the path it is set on, around the path's middle. */
const glyphsAlong = (
  text: string,
  along: string,
  state: State,
  building: Building
): void => {
  const track = trackOf(along);
  if (!(track && text)) {
    return;
  }
  const face = faceOf(state);
  const from =
    track.length / 2 + anchorShift(state.anchor, building.measure(face, text));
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
    middle: state.middle,
  });
};

/** The pieces of a text, in reading order. */
const piecesOf = (
  { children, props }: MarkOf<"text" | "tspan">,
  state: State,
  into: Piece[]
): void => {
  const { dx = 0, dy = 0, x, y } = props;
  let first = true;
  for (const child of children) {
    if (typeof child === "string") {
      into.push(
        first
          ? { dx, dy, state, text: child, x, y }
          : { dx: 0, dy: 0, state, text: child }
      );
      first = false;
    } else if (child.tag === "tspan") {
      const start = into.length;
      piecesOf(child, stateOf(state, child.props), into);
      const opened = into[start];
      // Where this text stands holds for a part that opens it.
      if (first && opened) {
        opened.x ??= x;
        opened.y ??= y;
        opened.dx += dx;
        opened.dy += dy;
      }
      first &&= into.length === start;
    }
  }
};

/** Runs that stand in one line from one place: `text-anchor` moves them together. */
const settled = (
  chunk: TextRun[],
  anchor: State["anchor"],
  end: number
): TextRun[] => {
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
  let anchor: State["anchor"] = "start";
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
  mark: MarkOf<"text">,
  parent: State,
  building: Building
): void => {
  const state = stateOf(parent, mark.props);
  const pieces: Piece[] = [];
  piecesOf(mark, state, pieces);
  if (mark.props.along !== undefined) {
    const text = pieces.map((piece) => piece.text).join("");
    glyphsAlong(text, mark.props.along, state, building);
    return;
  }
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
    middle: state.middle,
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

const clipOf = (clip: Mark | null | undefined): Clip | null => {
  if (!clip) {
    return null;
  }
  if (!isShape(clip)) {
    throw new Error(`A mark is cut to a shape, not to <${clip.tag}>`);
  }
  return { d: outlineOf(clip) };
};

const shapeInto = (
  mark: ShapeMark,
  parent: State,
  building: Building
): void => {
  const state = stateOf(parent, mark.props);
  const d = outlineOf(mark);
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
      clip: "clip" in mark.props ? clipOf(mark.props.clip) : null,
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
  { props }: MarkOf<"image">,
  parent: State,
  building: Building
): void => {
  const state = stateOf(parent, props);
  const { height, href, width, x, y } = props;
  if (!(href && width > 0 && height > 0)) {
    return;
  }
  building.hrefs.add(href);
  building.ops.push({
    alpha: state.opacity,
    box: boxUnder(state.matrix, {
      bottom: y + height,
      left: x,
      right: x + width,
      top: y,
    }),
    clip: clipOf(props.clip),
    height,
    href,
    kind: "image",
    matrix: state.matrix,
    slice: props.preserveAspectRatio !== "none",
    width,
    x,
    y,
  });
};

const into = (mark: Mark, state: State, building: Building): void => {
  if (isShape(mark)) {
    shapeInto(mark, state, building);
  } else if (mark.tag === "text") {
    textInto(mark, state, building);
  } else if (mark.tag === "image") {
    imageInto(mark, state, building);
  } else {
    const inside = stateOf(state, mark.props);
    for (const child of mark.children) {
      if (typeof child === "object") {
        into(child, inside, building);
      }
    }
  }
};

/** The drawing `mark` as a list to paint. */
export const sceneOf = (mark: Mark, measure: MeasureText): Scene => {
  const building: Building = {
    hrefs: new Set(),
    measure,
    ops: [],
    picks: [],
  };
  into(mark, START, building);
  return {
    hrefs: [...building.hrefs],
    ops: building.ops,
    picks: building.picks,
  };
};
