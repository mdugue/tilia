import type { CanvasRect, Viewport } from "@ui-sdk/core";

/** The size of the visible frame, in screen pixels. */
export interface Frame {
  height: number;
  width: number;
}

/** The part of the frame that nothing lies over, from its corner. */
export interface FreeFrame extends Frame {
  left: number;
  top: number;
}

/** How a view opens whose content may be too large to be read whole. */
export interface OpeningZoom {
  /** Around the home box, where the whole would be too small. */
  around: number;
  /** The least zoom at which the whole can be read. */
  whole: number;
}

/** The zooms a view stays between. */
export interface ZoomRange {
  max: number;
  min: number;
}

/** What the viewport allows; a placement never asks for less. */
export interface ZoomLimit {
  minZoom: number;
}

const HALF = 2;

/** The box around all of them; none around nothing. */
export const rectAround = (
  rects: readonly CanvasRect[]
): CanvasRect | undefined =>
  rects.length === 0
    ? undefined
    : {
        bottom: Math.max(...rects.map(({ bottom }) => bottom)),
        left: Math.min(...rects.map(({ left }) => left)),
        right: Math.max(...rects.map(({ right }) => right)),
        top: Math.min(...rects.map(({ top }) => top)),
      };

/** What stands nearest to a point, no further away than `reach`. */
export const nearestTo = <Item extends { x: number; y: number }>(
  items: readonly Item[],
  at: { x: number; y: number },
  reach = Number.POSITIVE_INFINITY
): Item | null => {
  let best: Item | null = null;
  let least = reach;
  for (const item of items) {
    const away = Math.hypot(item.x - at.x, item.y - at.y);
    if (away < least) {
      best = item;
      least = away;
    }
  }
  return best;
};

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
 * What is left of the frame beside or above what lies over it (a card, the
 * tools at the foot of a phone): of the sides there are, the one where the
 * content gets largest. `covers` are measured from the corner of the frame.
 */
export const freeFrame = (
  frame: Frame,
  covers: readonly CanvasRect[],
  content: CanvasRect,
  padding: number
): FreeFrame => {
  let free: FreeFrame = { ...frame, left: 0, top: 0 };
  for (const cover of covers) {
    const { height, left, top, width } = free;
    const right = left + width;
    const bottom = top + height;
    const isClear =
      cover.left >= right ||
      cover.right <= left ||
      cover.top >= bottom ||
      cover.bottom <= top;
    if (isClear) {
      continue;
    }
    const sides: FreeFrame[] = [
      { height, left, top, width: cover.left - left },
      { height, left: cover.right, top, width: right - cover.right },
      { height: cover.top - top, left, top, width },
      { height: bottom - cover.bottom, left, top: cover.bottom, width },
    ];
    let best = free;
    let largest = 0;
    for (const side of sides) {
      const zoom = zoomToFit(content, side, padding);
      if (zoom > largest) {
        best = side;
        largest = zoom;
      }
    }
    free = best;
  }
  return free;
};

/** A view of the free part, told from the corner of the frame. */
export const inFrame = (
  { x, y, zoom }: Viewport,
  { left, top }: FreeFrame
): Viewport => ({ x: x + left, y: y + top, zoom });

/** The offset along one axis that brings `from` to `to` in, if it fits. */
const bringIn = (
  offset: number,
  from: number,
  to: number,
  zoom: number,
  start: number,
  size: number
): number => {
  if ((to - from) * zoom > size) {
    return start + size / HALF - ((from + to) / HALF) * zoom;
  }
  return Math.max(
    start - from * zoom,
    Math.min(start + size - to * zoom, offset)
  );
};

/** The view moved just so far that `rect` is free in it, `padding` apart. */
export const keepIn = (
  { x, y, zoom }: Viewport,
  rect: CanvasRect,
  { height, left, top, width }: FreeFrame,
  padding: number
): Viewport => ({
  x: bringIn(
    x,
    rect.left,
    rect.right,
    zoom,
    left + padding,
    width - HALF * padding
  ),
  y: bringIn(
    y,
    rect.top,
    rect.bottom,
    zoom,
    top + padding,
    height - HALF * padding
  ),
  zoom,
});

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
 * The view that shows all of `rect`. A tree so wide that no zoom allowed
 * shows it whole is seen from as far as there is, with its middle in the
 * middle.
 */
export const fitView = (
  rect: CanvasRect,
  frame: Frame,
  { max, min }: ZoomRange,
  padding: number
): Viewport => {
  const whole = Math.min(max, zoomToFit(rect, frame, padding));
  return homeView(rect, rect, frame, Math.max(min, whole), padding);
};

/**
 * The zoom for going home from `current`: readable, but never so close
 * that the home box does not fit.
 */
export const homeZoom = (
  home: CanvasRect,
  frame: Frame,
  current: number,
  reading: ZoomRange,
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
  /** Who belongs to it: in view as well, as long as they can be read. */
  near?: CanvasRect;
  /** Fitting the whole content zooms in no further than this. */
  fitMaxZoom: number;
  minZoom: number;
  padding: number;
  opening: OpeningZoom;
}

/**
 * Where a view starts when the whole content is too large to be read
 * (many generations, a phone): at a zoom at which the persons have names,
 * with the home box whole and as much of the rest of the tree as fits
 * around it. `null` when the view starts with the whole content fitted.
 */
export const startView = ({
  bounds,
  fitMaxZoom,
  frame,
  home,
  minZoom,
  near,
  opening,
  padding,
}: StartOptions): Viewport | null => {
  // A frame without room inside its padding has nothing to place in yet.
  const room = frame.width > HALF * padding && frame.height > HALF * padding;
  if (!room) {
    return null;
  }
  const whole = Math.min(fitMaxZoom, zoomToFit(bounds, frame, padding));
  if (!home || whole >= opening.whole) {
    return null;
  }
  const middle =
    near && zoomToFit(near, frame, padding) >= opening.whole ? near : home;
  const zoom = Math.max(
    whole,
    minZoom,
    Math.min(opening.around, zoomToFit(middle, frame, padding))
  );
  return homeView(bounds, middle, frame, zoom, padding);
};
