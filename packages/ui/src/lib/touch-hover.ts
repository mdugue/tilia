import { useEffect } from "react";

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

/** Whether a mouse's hover counts, and since when the last touch was. */
export interface HoverState {
  readonly touch: boolean;
  readonly touchedAt: number;
}

export const NO_TOUCH: HoverState = { touch: false, touchedAt: -Infinity };

/** The state after an event: a touch starts it, a mouse that moved ends it. */
export const nextHoverState = (
  state: HoverState,
  event: PointerFacts
): HoverState => {
  if (event.pointerType === "touch") {
    return { touch: true, touchedAt: event.at };
  }
  const movedByItself =
    event.type === "pointermove" &&
    event.pointerType === "mouse" &&
    event.moved &&
    event.at - state.touchedAt > AFTER_TOUCH_MS;
  return state.touch && movedByItself ? { ...state, touch: false } : state;
};

/** Whether an event is a hover the browser made up after a touch. */
export const isMadeUpHover = (
  state: HoverState,
  event: PointerFacts
): boolean =>
  state.touch &&
  event.pointerType === "mouse" &&
  (event.type === "pointerover" || event.type === "pointerenter");

const factsOf = (event: PointerEvent): PointerFacts => ({
  at: event.timeStamp,
  moved: event.movementX !== 0 || event.movementY !== 0,
  pointerType: event.pointerType,
  type: event.type,
});

/** Keeps made-up hovers away from the page; mounted once in the shell. */
export const useTouchHover = (): void => {
  useEffect(() => {
    let state = NO_TOUCH;
    const watch = (event: PointerEvent) => {
      state = nextHoverState(state, factsOf(event));
    };
    const filter = (event: PointerEvent) => {
      if (isMadeUpHover(state, factsOf(event))) {
        event.stopImmediatePropagation();
      }
    };
    const options = { capture: true, passive: true };
    const watched = ["pointerdown", "pointermove"] as const;
    const filtered = ["pointerover", "pointerenter"] as const;
    for (const type of watched) {
      globalThis.addEventListener(type, watch, options);
    }
    for (const type of filtered) {
      globalThis.addEventListener(type, filter, options);
    }
    return () => {
      for (const type of watched) {
        globalThis.removeEventListener(type, watch, options);
      }
      for (const type of filtered) {
        globalThis.removeEventListener(type, filter, options);
      }
    };
  }, []);
};
