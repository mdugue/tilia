import type { CanvasRect, Viewport } from "@ui-sdk/core";

/** The size of the visible frame, in screen pixels. */
export interface Frame {
  height: number;
  width: number;
}

/** Zooms between which a person on a canvas can be read. */
export interface ReadingZoom {
  max: number;
  min: number;
}

const HALF = 2;

const widthOf = (rect: CanvasRect): number => rect.right - rect.left;
const heightOf = (rect: CanvasRect): number => rect.bottom - rect.top;

/** The largest zoom at which `rect` fits the frame with `padding` around it. */
export const zoomToFit = (
  rect: CanvasRect,
  frame: Frame,
  padding: number
): number =>
  Math.min(
    (frame.width - HALF * padding) / Math.max(widthOf(rect), 1),
    (frame.height - HALF * padding) / Math.max(heightOf(rect), 1)
  );

/**
 * The offset along one axis at which content from `from` to `to` (canvas
 * units, at `zoom`) uses the frame best: centred when it is smaller than
 * the frame; otherwise as near `wanted` as it can be without leaving empty
 * room at an edge while content lies past the other one.
 */
const settle = (
  wanted: number,
  from: number,
  to: number,
  zoom: number,
  frame: number,
  padding: number
): number => {
  const size = (to - from) * zoom;
  if (size <= frame - HALF * padding) {
    return (frame - size) / HALF - from * zoom;
  }
  const first = padding - from * zoom;
  const last = frame - padding - to * zoom;
  return Math.min(first, Math.max(last, wanted));
};

/**
 * The view at `zoom` that has `home` in its middle as far as the content
 * allows: a tree that grows away from its person to one side (a pedigree)
 * puts that person at the edge and fills the rest of the frame with the
 * tree, instead of half a frame of nothing.
 */
export const homeView = (
  bounds: CanvasRect,
  home: CanvasRect,
  frame: Frame,
  zoom: number,
  padding: number
): Viewport => {
  const centreX = (home.left + home.right) / HALF;
  const centreY = (home.top + home.bottom) / HALF;
  return {
    x: settle(
      frame.width / HALF - centreX * zoom,
      bounds.left,
      bounds.right,
      zoom,
      frame.width,
      padding
    ),
    y: settle(
      frame.height / HALF - centreY * zoom,
      bounds.top,
      bounds.bottom,
      zoom,
      frame.height,
      padding
    ),
    zoom,
  };
};

/**
 * The zoom for going home from `current`: readable, but never so close
 * that the home box (a person and their parents) does not fit.
 */
export const homeZoom = (
  home: CanvasRect,
  frame: Frame,
  current: number,
  reading: ReadingZoom,
  padding: number
): number =>
  Math.min(
    Math.min(reading.max, Math.max(current, reading.min)),
    zoomToFit(home, frame, padding)
  );

export interface StartOptions {
  bounds: CanvasRect;
  frame: Frame;
  home?: CanvasRect;
  /** Fitting the whole content zooms in no further than this. */
  fitMaxZoom: number;
  padding: number;
  reading: ReadingZoom;
}

/**
 * Where a view starts: the whole content when it can be read that way.
 * When it is too large for that (many generations, a phone), at a zoom at
 * which the persons can be read, with the home box whole and as much of
 * the rest of the tree as fits around it.
 */
export const startView = ({
  bounds,
  fitMaxZoom,
  frame,
  home,
  padding,
  reading,
}: StartOptions): Viewport => {
  const whole = Math.min(fitMaxZoom, zoomToFit(bounds, frame, padding));
  if (!home || whole >= reading.min) {
    return homeView(bounds, bounds, frame, whole, padding);
  }
  const zoom = Math.max(
    whole,
    homeZoom(home, frame, reading.min, reading, padding)
  );
  return homeView(bounds, home, frame, zoom, padding);
};
