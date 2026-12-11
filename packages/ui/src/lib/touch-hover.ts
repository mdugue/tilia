/*
 * A finger does not hover, but browsers act as if a mouse were left where
 * it last touched: Safari on iOS sends `pointerenter` of a mouse with
 * every tap (WebKit bug 214609), and Chromium sends `pointerover` of a
 * mouse whenever something moves under the place last touched, as the
 * tree does when it glides to a new person. Each of these opened the
 * person preview for a moment, lit up relatives on the tree or marked a
 * figure, as if the hand were resting there.
 *
 * So after a touch, a mouse counts again only once it has moved by
 * itself: a real `pointermove` of a mouse, a little after the last touch.
 * Until then its `pointerover` and `pointerenter` stop at the window and
 * reach neither ui-sdk nor React. Leaving is let through, so whatever a
 * real mouse opened before still closes. A tablet with a trackpad and a
 * laptop with a touch screen switch back with the first move of the
 * pointer.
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

/** Whether an event is a hover the browser made up after a touch. */
export const isMadeUpHover = (
  touchedAt: TouchedAt,
  event: Pick<PointerFacts, "type" | "pointerType">
): boolean =>
  touchedAt !== null &&
  event.pointerType === "mouse" &&
  (event.type === "pointerover" || event.type === "pointerenter");

const WATCHED = [
  "pointerdown",
  "pointermove",
  "pointerover",
  "pointerenter",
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
