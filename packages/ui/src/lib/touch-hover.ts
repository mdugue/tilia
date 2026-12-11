/*
 * A finger does not hover, but browsers act as if it did. A finger sends
 * `pointerover` and `pointerout` of its own, which React turns into
 * `onPointerEnter`. After it lifts, a mouse seems to rest where it last
 * touched: Safari on iOS sends `pointerenter` of a mouse with every tap
 * (WebKit bug 214609), and Chromium sends `pointerover` and `pointerout`
 * of a mouse whenever something moves under that place, as the tree does
 * when it glides to a new person. Each of these opened the person preview
 * for a moment, lit up relatives on the tree or marked a figure.
 *
 * So the window stops a finger's `pointerover`, `pointerenter` and
 * `pointerout`, and after a touch a mouse's too, until a mouse moves by
 * itself: a real `pointermove` a little after the finger lifted. Only
 * JavaScript is spared this way; CSS `:hover` waits for `(hover: hover)`.
 * `pointerleave` is let through, so what a real mouse opened still
 * closes. A tablet with a trackpad and a laptop with a touch screen switch
 * back with the first move of the pointer.
 */

/** How long after a touch the mouse events a browser makes up still come. */
export const AFTER_TOUCH_MS = 800;

/** What a pointer event says about the hand. */
interface PointerFacts {
  readonly type: string;
  readonly pointerType: string;
  readonly moved: boolean;
  readonly at: number;
}

/** When the last touch was, or `null` while a mouse counts. */
export type TouchedAt = number | null;

/** A touch starts the time of made-up hovers, a mouse that moved ends it. */
export const nextTouchedAt = (
  touchedAt: TouchedAt,
  event: PointerFacts
): TouchedAt => {
  if (event.pointerType === "touch") {
    return event.at;
  }
  const movedByItself =
    touchedAt !== null &&
    event.type === "pointermove" &&
    event.pointerType === "mouse" &&
    event.moved &&
    event.at - touchedAt > AFTER_TOUCH_MS;
  return movedByItself ? null : touchedAt;
};

const CROSSING_TYPES = ["pointerover", "pointerenter", "pointerout"] as const;
const CROSSINGS: ReadonlySet<string> = new Set(CROSSING_TYPES);

/** Whether an event is a hover no hand made: a finger's, or a made-up mouse's. */
export const isMadeUpHover = (
  touchedAt: TouchedAt,
  event: Pick<PointerFacts, "type" | "pointerType">
): boolean => {
  if (!CROSSINGS.has(event.type)) {
    return false;
  }
  if (event.pointerType === "touch") {
    return true;
  }
  return touchedAt !== null && event.pointerType === "mouse";
};

// Lifting the finger starts the time again: a long press can outlast it.
const WATCHED = [
  "pointerdown",
  "pointermove",
  "pointerup",
  "pointercancel",
  ...CROSSING_TYPES,
] as const;

/** Keeps made-up hovers away from the page; returns how to stop. */
export const watchTouchHover = (): (() => void) => {
  let touchedAt: TouchedAt = null;
  const onPointer = (event: PointerEvent) => {
    // Without a touch, a mouse moving about costs one comparison.
    if (touchedAt === null && event.pointerType !== "touch") {
      return;
    }
    if (isMadeUpHover(touchedAt, event)) {
      event.stopImmediatePropagation();
      return;
    }
    touchedAt = nextTouchedAt(touchedAt, {
      at: event.timeStamp,
      moved: event.movementX !== 0 || event.movementY !== 0,
      pointerType: event.pointerType,
      type: event.type,
    });
  };
  const stop = new AbortController();
  for (const type of WATCHED) {
    globalThis.addEventListener(type, onPointer, {
      capture: true,
      passive: true,
      signal: stop.signal,
    });
  }
  return () => {
    stop.abort();
  };
};
