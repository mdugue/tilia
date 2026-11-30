/** The part of `Element` the drag logic needs; lets tests use plain fakes. */
export interface ClosestTarget {
  closest: (selector: string) => ClosestTarget | null;
}

export const DRAG_REGION = "[data-drag-region]";

/** Things that must keep their own mouse behaviour inside a drag region. */
export const NO_DRAG = [
  "button",
  "a",
  "input",
  "textarea",
  "select",
  "summary",
  "label",
  "[role]",
  "[contenteditable='true']",
  "[data-no-drag]",
].join(", ");

/**
 * True when a mouse press on `target` should move the window: it sits in a
 * region the UI marked as title-bar-like and not on a control inside it.
 */
export const isWindowDragTarget = (target: ClosestTarget | null): boolean =>
  target !== null &&
  target.closest(DRAG_REGION) !== null &&
  target.closest(NO_DRAG) === null;

const EDITABLE = "input, textarea, [contenteditable='true']";

/** True when the native text context menu (copy, paste, …) should appear. */
export const wantsTextContextMenu = (
  target: ClosestTarget | null,
  selectedText: string
): boolean =>
  (target !== null && target.closest(EDITABLE) !== null) ||
  selectedText.trim() !== "";

const EXTERNAL_PROTOCOLS = new Set(["http:", "https:", "mailto:"]);

/** The URL to hand to the system browser, or `null` for in-app links. */
export const externalUrl = (
  href: string | null,
  appOrigin: string
): string | null => {
  if (!href) {
    return null;
  }
  try {
    const url = new URL(href, appOrigin);
    const external =
      EXTERNAL_PROTOCOLS.has(url.protocol) && url.origin !== appOrigin;
    return external ? url.href : null;
  } catch {
    return null;
  }
};
