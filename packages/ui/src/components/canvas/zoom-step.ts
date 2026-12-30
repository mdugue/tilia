/** One press on + or − in every picture: canvas, map and time. */
export const ZOOM_STEP = 1.6;

interface Zoom {
  fit: () => void;
  zoomIn: () => void;
  zoomOut: () => void;
}

/**
 * What a key does to the zoom, the same in map and time as on the canvas.
 * Returns whether it did something.
 */
export const zoomByKey = (
  { fit, zoomIn, zoomOut }: Zoom,
  event: Pick<
    KeyboardEvent,
    "altKey" | "ctrlKey" | "key" | "metaKey" | "preventDefault"
  >
): boolean => {
  if (event.ctrlKey || event.metaKey || event.altKey) {
    return false;
  }
  const run = {
    "+": zoomIn,
    "-": zoomOut,
    "0": fit,
    "=": zoomIn,
    _: zoomOut,
  }[event.key];
  if (!run) {
    return false;
  }
  event.preventDefault();
  run();
  return true;
};
