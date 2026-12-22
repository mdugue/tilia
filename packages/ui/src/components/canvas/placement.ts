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

/** What the viewport allows; a placement never asks for less. */
export interface ZoomLimit {
  minZoom: number;
}

const HALF = 2;

export const sameRect = (a: CanvasRect, b: CanvasRect): boolean =>
  a.left === b.left &&
  a.top === b.top &&
  a.right === b.right &&
  a.bottom === b.bottom;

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
export const settle = (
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
 * that the home box does not fit.
 */
export const homeZoom = (
  home: CanvasRect,
  frame: Frame,
  current: number,
  reading: ReadingZoom,
  padding: number,
  { minZoom }: ZoomLimit
): number =>
  Math.max(
    minZoom,
    Math.min(
      Math.min(reading.max, Math.max(current, reading.min)),
      zoomToFit(home, frame, padding)
    )
  );

/**
 * The view that shows `rect` in the middle of the frame at `zoom`, or
 * further out where it does not fit at it. What is much longer than the
 * frame (a life on a time axis) keeps half of `zoom` and shows its
 * beginning, where its name stands.
 */
export const closeView = (
  rect: CanvasRect,
  frame: Frame,
  zoom: number,
  padding: number
): Viewport => {
  const near = Math.min(
    zoom,
    Math.max(zoom / HALF, zoomToFit(rect, frame, padding))
  );
  // As far to its beginning as there is.
  const start = Number.POSITIVE_INFINITY;
  return {
    x: settle(start, rect.left, rect.right, near, frame.width, padding),
    y: settle(start, rect.top, rect.bottom, near, frame.height, padding),
    zoom: near,
  };
};

export interface StartOptions {
  bounds: CanvasRect;
  frame: Frame;
  home?: CanvasRect;
  /** Fitting the whole content zooms in no further than this. */
  fitMaxZoom: number;
  minZoom: number;
  padding: number;
  reading: ReadingZoom;
}

/**
 * Where a view starts when the whole content is too large to be read
 * (many generations, a phone): at a zoom at which the persons can be read,
 * with the home box whole and as much of the rest of the tree as fits
 * around it. `null` when the view starts with the whole content fitted.
 */
export const startView = ({
  bounds,
  fitMaxZoom,
  frame,
  home,
  minZoom,
  padding,
  reading,
}: StartOptions): Viewport | null => {
  // A frame without room inside its padding has nothing to place in yet.
  const room = frame.width > HALF * padding && frame.height > HALF * padding;
  if (!room) {
    return null;
  }
  const whole = Math.min(fitMaxZoom, zoomToFit(bounds, frame, padding));
  if (!home || whole >= reading.min) {
    return null;
  }
  const zoom = Math.max(
    whole,
    homeZoom(home, frame, reading.min, reading, padding, { minZoom })
  );
  return homeView(bounds, home, frame, zoom, padding);
};
