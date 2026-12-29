/** One press on + or − in every picture: canvas, map and time. */
export const ZOOM_STEP = 1.6;

interface Zoom {
  fit: () => void;
  zoomIn: () => void;
  zoomOut: () => void;
}

/** What a key does to the zoom, the same in map and time as on the canvas. */
export const zoomByKey = (
  { fit, zoomIn, zoomOut }: Zoom,
  event: Pick<
    KeyboardEvent,
    "altKey" | "ctrlKey" | "key" | "metaKey" | "preventDefault"
  >
): void => {
  if (event.ctrlKey || event.metaKey || event.altKey) {
    return;
  }
  const run = {
    "+": zoomIn,
    "-": zoomOut,
    "0": fit,
    "=": zoomIn,
    _: zoomOut,
  }[event.key];
  if (run) {
    event.preventDefault();
    run();
  }
};
