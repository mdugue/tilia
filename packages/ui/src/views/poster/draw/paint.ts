import type { Box, Matrix } from "./matrix";
import type {
  GlyphOp,
  ImageOp,
  Op,
  Scene,
  ShapeOp,
  TextFace,
  TextOp,
} from "./scene";

/*
 * Paints a scene on a canvas: the part of the sheet the canvas shows, at
 * its size. What lies outside is skipped, and so is text too small to be
 * told from a smudge, which is most of the work on a poster seen whole.
 */

/** Which part of the sheet a canvas shows. */
export interface View {
  /** Canvas pixels for one unit of the sheet. */
  scale: number;
  /** The sheet's point at the canvas's upper left corner. */
  left: number;
  top: number;
}

export type Context =
  | OffscreenCanvasRenderingContext2D
  | CanvasRenderingContext2D;

/** Letters lower than this many pixels are not drawn. */
const SMALLEST_TEXT = 1.2;

const outside = (box: Box, seen: Box): boolean =>
  box.right < seen.left ||
  box.left > seen.right ||
  box.bottom < seen.top ||
  box.top > seen.bottom;

/** How much `matrix` enlarges. */
const growthOf = ([a, b, c, d]: Matrix): number =>
  Math.sqrt(Math.abs(a * d - b * c));

const paths = new WeakMap<object, Path2D>();
/** The path `d` of a shape, made once for it, not on every paint or press. */
export const pathOf = (key: object, d: string): Path2D => {
  let path = paths.get(key);
  if (!path) {
    path = new Path2D(d);
    paths.set(key, path);
  }
  return path;
};

const place = (context: Context, view: View, matrix: Matrix): void => {
  const { scale } = view;
  context.setTransform(
    scale * matrix[0],
    scale * matrix[1],
    scale * matrix[2],
    scale * matrix[3],
    scale * (matrix[4] - view.left),
    scale * (matrix[5] - view.top)
  );
};

const stroke = (context: Context, op: ShapeOp, path: Path2D): void => {
  const { paint } = op;
  if (!paint.stroke) {
    return;
  }
  context.globalAlpha = paint.strokeAlpha;
  context.strokeStyle = paint.stroke;
  context.lineWidth = paint.lineWidth;
  // oxlint-disable-next-line typescript/no-unsafe-type-assertion -- the words SVG and a canvas share
  context.lineCap = paint.cap as CanvasLineCap;
  // oxlint-disable-next-line typescript/no-unsafe-type-assertion -- the words SVG and a canvas share
  context.lineJoin = paint.join as CanvasLineJoin;
  context.setLineDash(paint.dash ? [...paint.dash] : []);
  context.stroke(path);
};

const fill = (context: Context, op: ShapeOp, path: Path2D): void => {
  const { paint } = op;
  if (paint.fill) {
    context.globalAlpha = paint.fillAlpha;
    context.fillStyle = paint.fill;
    context.fill(path);
  }
};

const shape = (context: Context, op: ShapeOp): void => {
  const path = pathOf(op, op.d);
  if (op.clip) {
    context.save();
    context.clip(pathOf(op.clip, op.clip.d));
  }
  if (op.paint.strokeFirst) {
    stroke(context, op, path);
    fill(context, op, path);
  } else {
    fill(context, op, path);
    stroke(context, op, path);
  }
  if (op.clip) {
    context.restore();
  }
};

/**
 * Letters are set at the size they have on the canvas, not small and
 * enlarged by the canvas: Safari draws a letter at the size of its font
 * and enlarges that picture, which is coarse on a poster zoomed in.
 * So the canvas keeps the text's turn and place and loses its growth
 * (`grown`), and sizes and places are multiplied by it instead.
 */
const placeText = (context: Context, view: View, matrix: Matrix): number => {
  const grown = view.scale * growthOf(matrix) || 1;
  const { scale } = view;
  context.setTransform(
    (scale * matrix[0]) / grown,
    (scale * matrix[1]) / grown,
    (scale * matrix[2]) / grown,
    (scale * matrix[3]) / grown,
    scale * (matrix[4] - view.left),
    scale * (matrix[5] - view.top)
  );
  return grown;
};

/** Small capitals made from large ones are this high against them. */
const CAPS_SIZE = 0.7;

/** What a canvas can be told about its letters; Safari's knows neither. */
const canSetCaps = (context: Context): boolean => "fontVariantCaps" in context;
const canSpace = (context: Context): boolean => "letterSpacing" in context;

/**
 * Sets the font of `face` at `size` pixels. Small capitals the canvas does
 * not know are set as large ones, smaller: `lettersOf` gives them.
 */
export const setFont = (
  context: Context,
  face: TextFace,
  size: number
): void => {
  const made = face.caps && !canSetCaps(context);
  context.font = face.font.replace(
    `${face.size}px`,
    `${made ? size * CAPS_SIZE : size}px`
  );
  if (canSetCaps(context)) {
    context.fontVariantCaps = face.caps ? "all-small-caps" : "normal";
  }
};

/** `text` as it is handed to the canvas once `setFont` has set `face`. */
export const lettersOf = (
  context: Context,
  face: TextFace,
  text: string
): string =>
  face.caps && !canSetCaps(context) ? text.toLocaleUpperCase() : text;

const setSpacing = (context: Context, spacing: number): void => {
  if (canSpace(context)) {
    context.letterSpacing = `${spacing}px`;
  }
};

const LETTERS = new Intl.Segmenter();

/** Where each part of `text` goes: letter by letter where the canvas cannot space them. */
const spaced = (
  context: Context,
  text: string,
  spacing: number
): { text: string; x: number }[] => {
  if (spacing === 0 || canSpace(context)) {
    return [{ text, x: 0 }];
  }
  let x = 0;
  return Array.from(LETTERS.segment(text), ({ segment }) => {
    const placed = { text: segment, x };
    x += context.measureText(segment).width + spacing;
    return placed;
  });
};

const text = (context: Context, view: View, op: TextOp): void => {
  const grown = placeText(context, view, op.matrix);
  context.textAlign = "left";
  context.textBaseline = op.middle ? "middle" : "alphabetic";
  for (const run of op.runs) {
    setFont(context, run, run.size * grown);
    setSpacing(context, run.spacing * grown);
    const parts = spaced(
      context,
      lettersOf(context, run, run.text),
      run.spacing * grown
    );
    context.globalAlpha = run.alpha;
    if (op.halo) {
      context.strokeStyle = op.halo.colour;
      context.lineWidth = op.halo.width * grown;
      // oxlint-disable-next-line typescript/no-unsafe-type-assertion -- the words SVG and a canvas share
      context.lineJoin = op.halo.join as CanvasLineJoin;
      context.setLineDash([]);
      for (const part of parts) {
        context.strokeText(part.text, run.x * grown + part.x, run.y * grown);
      }
    }
    context.fillStyle = run.fill;
    for (const part of parts) {
      context.fillText(part.text, run.x * grown + part.x, run.y * grown);
    }
  }
};

const glyphs = (context: Context, view: View, op: GlyphOp): void => {
  context.textAlign = "left";
  context.textBaseline = op.middle ? "middle" : "alphabetic";
  context.globalAlpha = op.alpha;
  context.fillStyle = op.fill;
  const grown = placeText(context, view, op.matrix);
  setFont(context, op, op.size * grown);
  setSpacing(context, op.spacing * grown);
  const upright = context.getTransform();
  for (const glyph of op.glyphs) {
    context.setTransform(upright);
    context.translate(glyph.x * grown, glyph.y * grown);
    context.rotate(glyph.angle);
    context.fillText(
      lettersOf(context, op, glyph.text),
      -glyph.half * grown,
      0
    );
  }
};

/** The part of a picture that fills `width` × `height` when cut to it. */
const sliceOf = (
  picture: { width: number; height: number },
  width: number,
  height: number
): [number, number, number, number] => {
  const scale = Math.max(width / picture.width, height / picture.height);
  const w = width / scale;
  const h = height / scale;
  return [(picture.width - w) / 2, (picture.height - h) / 2, w, h];
};

const image = (
  context: Context,
  op: ImageOp,
  pictures: ReadonlyMap<string, ImageBitmap>
): void => {
  const picture = pictures.get(op.href);
  if (!picture) {
    return;
  }
  context.save();
  if (op.clip) {
    context.clip(pathOf(op.clip, op.clip.d));
  }
  context.globalAlpha = op.alpha;
  const [sx, sy, sw, sh] = op.slice
    ? sliceOf(picture, op.width, op.height)
    : [0, 0, picture.width, picture.height];
  context.drawImage(picture, sx, sy, sw, sh, op.x, op.y, op.width, op.height);
  context.restore();
};

const tooSmall = (op: Op, view: View): boolean =>
  (op.kind === "text" || op.kind === "glyphs") &&
  op.size * growthOf(op.matrix) * view.scale < SMALLEST_TEXT;

/**
 * Paints the part of `scene` that `view` shows on a canvas of `width` ×
 * `height` pixels, over what is there.
 */
export const paintScene = (
  context: Context,
  scene: Scene,
  view: View,
  size: { width: number; height: number },
  pictures: ReadonlyMap<string, ImageBitmap>
): void => {
  const seen: Box = {
    bottom: view.top + size.height / view.scale,
    left: view.left,
    right: view.left + size.width / view.scale,
    top: view.top,
  };
  for (const op of scene.ops) {
    if (outside(op.box, seen) || tooSmall(op, view)) {
      continue;
    }
    if (op.kind === "text") {
      text(context, view, op);
    } else if (op.kind === "glyphs") {
      glyphs(context, view, op);
    } else {
      place(context, view, op.matrix);
      if (op.kind === "shape") {
        shape(context, op);
      } else {
        image(context, op, pictures);
      }
    }
  }
  context.setTransform(1, 0, 0, 1, 0, 0);
  context.globalAlpha = 1;
};
