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
  el.addEventListener("touchstart", countFingers, { passive: true });
  el.addEventListener("touchend", countFingers);
  el.addEventListener("touchcancel", countFingers);
  el.addEventListener("gesturestart", pinch);
  el.addEventListener("gesturechange", pinch);
  return () => {
    el.removeEventListener("touchstart", countFingers);
    el.removeEventListener("touchend", countFingers);
    el.removeEventListener("touchcancel", countFingers);
    el.removeEventListener("gesturestart", pinch);
    el.removeEventListener("gesturechange", pinch);
  };
};
