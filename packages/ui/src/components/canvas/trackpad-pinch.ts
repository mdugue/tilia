/** What WebKit sends for a pinch on a trackpad, in place of a wheel. */
interface PinchEvent extends UIEvent {
  scale: number;
  clientX: number;
  clientY: number;
}

const isPinch = (event: Event): event is PinchEvent =>
  "scale" in event && typeof event.scale === "number";

/**
 * WebKit (Safari, the Mac app) reports a trackpad pinch by events of its
 * own. Fingers on glass send them too, but pinch as pointers, so nothing is
 * reported while one of them is down. `onPinch` gets the step since the last
 * event; returns the cleanup.
 */
export const bindTrackpadPinch = (
  el: HTMLElement,
  onPinch: (factor: number, at: { x: number; y: number }, event: Event) => void
): (() => void) => {
  let fingers = 0;
  let scale = 1;
  const countFingers = (event: TouchEvent): void => {
    fingers = event.touches.length;
  };
  const pinch = (event: Event): void => {
    event.preventDefault();
    if (!isPinch(event)) {
      return;
    }
    if (event.type === "gesturestart") {
      ({ scale } = event);
    } else if (fingers === 0 && event.scale > 0) {
      const at = { x: event.clientX, y: event.clientY };
      onPinch(event.scale / scale, at, event);
      ({ scale } = event);
    }
  };
  const stop = new AbortController();
  const { signal } = stop;
  el.addEventListener("touchstart", countFingers, { passive: true, signal });
  el.addEventListener("touchend", countFingers, { signal });
  el.addEventListener("touchcancel", countFingers, { signal });
  el.addEventListener("gesturestart", pinch, { signal });
  el.addEventListener("gesturechange", pinch, { signal });
  return () => {
    stop.abort();
  };
};
