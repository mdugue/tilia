import { useLayoutEffect, useMemo, useRef, useState } from "react";
import type { RefObject } from "react";

import { prefersReducedMotion } from "../../components/canvas/canvas";
import {
  smoothZoomFactor,
  wheelZoomFactor,
} from "../../components/canvas/gestures";
import { bindTrackpadPinch } from "../../components/canvas/trackpad-pinch";
import { ZOOM_STEP } from "../../components/canvas/zoom-step";
import { glide } from "../../lib/glide";
import { carryWithin } from "../tree/carry";
import type { Point } from "../tree/glide";
import {
  ALL_LIVES,
  AXIS,
  CLOSEST,
  EDGE,
  heldAt,
  placeOf,
  startBetween,
} from "./layout";
import type { Held, Scale, TimeLayout } from "./layout";

/*
 * The zoom of the time. It is a page that scrolls, not a canvas: a wheel and
 * two fingers scroll it, a pinch or Ctrl / ⌘ with the wheel zooms, and what
 * lies under the fingers stays there however the rows grow around it.
 */

/** A wheel event with Ctrl of so many pixels is a notch and not a pinch. */
const NOTCH = 50;
/** What is held stays so far from the sides, in pixels. */
const INSIDE = 24;
/** The part of the view, from above, whose lives it follows. */
const FOLLOWED = { from: 0.2, to: 0.8 } as const;
/** Between these parts of the view, from the side, their lives begin. */
const STARTS = { from: 0.06, to: 0.6 } as const;
/** The hand has let go of the zoom once nothing came for so long. */
const REST_MS = 160;

/** A zoom on its way into the picture: what stays, and where. */
interface Step {
  /** From the corner of the view. */
  at: Point;
  /** The zoom it starts from. */
  from: number;
  held: Held | null;
  /** Persons who change their place glide there once it is known. */
  land: (() => void) | null;
}

interface Picture {
  axis: Scale;
  layout: TimeLayout;
}

interface OnScreen {
  clientX: number;
  clientY: number;
}

const placeIn = (
  view: EventTarget | null,
  { clientX, clientY }: OnScreen
): Point => {
  const box = view instanceof Element ? view.getBoundingClientRect() : null;
  return { x: clientX - (box?.left ?? 0), y: clientY - (box?.top ?? 0) };
};

const createZoom = (show: (zoom: number) => void) => {
  /** What scrolls, and the lives in it. */
  let view: HTMLElement | null = null;
  let drawing: HTMLElement | null = null;
  let zoom = 1;
  /** Where a glide is going: another press goes on from there. */
  let goal = 1;
  let picture: Picture | null = null;
  let step: Step | null = null;
  let stopGlide: (() => void) | null = null;
  let rest: ReturnType<typeof setTimeout> | undefined;
  /** How far down the view was when it last followed the lives. */
  let scrolled = 0;

  /** What the buttons and keys hold: the chosen person, else the middle. */
  const middle = (): Point => {
    const width = view?.clientWidth ?? 0;
    const height = view?.clientHeight ?? 0;
    const chosen = drawing
      ?.querySelector(".urahn-life[aria-current]")
      ?.getBoundingClientRect();
    if (chosen) {
      const { x, y } = placeIn(view, {
        clientX: chosen.left,
        clientY: chosen.top + chosen.height / 2,
      });
      if (y > AXIS && y < height && x < width && x + chosen.width > 0) {
        return { x: Math.max(0, x), y };
      }
    }
    return { x: width / 2, y: (height + AXIS) / 2 };
  };
  const to = (wanted: number, at: Point): void => {
    const next = Math.min(CLOSEST, Math.max(1, wanted));
    if (next === zoom || !view || !picture) {
      return;
    }
    const { axis, layout } = picture;
    // Several steps before the next picture: they hold on to the same.
    if (!step) {
      const left = view.scrollLeft - EDGE;
      const held = heldAt(layout, axis, {
        x: left + at.x,
        y: view.scrollTop + at.y - AXIS,
      });
      const x = held ? held.x - left : at.x;
      step = {
        at: {
          x: Math.min(view.clientWidth - INSIDE, Math.max(INSIDE, x)),
          y: at.y,
        },
        from: zoom,
        held,
        land: null,
      };
    }
    const isOther = next >= ALL_LIVES !== zoom >= ALL_LIVES;
    if (isOther && drawing && !prefersReducedMotion()) {
      step.land = carryWithin(drawing);
    }
    zoom = next;
    show(next);
  };
  const glideTo = (wanted: number): void => {
    stopGlide?.();
    const at = middle();
    const start = zoom;
    const end = Math.min(CLOSEST, Math.max(1, wanted));
    goal = end;
    if (prefersReducedMotion()) {
      to(end, at);
      return;
    }
    stopGlide = glide(
      (progress) => {
        to(start * (end / start) ** progress, at);
      },
      () => {
        to(end, at);
      }
    );
  };
  const byHand = (factor: number, at: Point): void => {
    stopGlide?.();
    to(zoom * factor, at);
    goal = zoom;
  };

  return {
    attach: (scroller: HTMLElement, lives: HTMLElement): void => {
      view = scroller;
      drawing = lives;
    },
    /** The picture of a zoom is there: what was held goes back in place. */
    drawn: (now: Picture): void => {
      picture = now;
      if (!step || !view || !drawing) {
        return;
      }
      const { at, from, held, land } = step;
      step = null;
      // Rows glide when they change their order, not under a zoom.
      const { dataset } = drawing;
      dataset.still = "";
      clearTimeout(rest);
      rest = setTimeout(() => {
        delete dataset.still;
      }, REST_MS);
      const y = held ? placeOf(now.layout, held) : null;
      if (y !== null) {
        view.scrollTop = y + AXIS - at.y;
      }
      if (held) {
        const x = (held.x * now.layout.zoom) / from;
        view.scrollLeft = EDGE + x - at.x;
      }
      scrolled = view.scrollTop;
      // The rows in view are wanted in this frame, not in the next one.
      view.dispatchEvent(new Event("scroll"));
      if (land) {
        queueMicrotask(land);
      }
    },
    /**
     * Whoever goes down the rows meets later lives: the years come along, as
     * far as it takes for those in the middle to be in view.
     */
    follow: (behavior: ScrollBehavior): void => {
      if (!view || !picture || view.scrollTop === scrolled) {
        return;
      }
      scrolled = view.scrollTop;
      const { clientHeight, clientWidth, scrollLeft } = view;
      const start = startBetween(
        picture.layout,
        picture.axis,
        scrolled + clientHeight * FOLLOWED.from - AXIS,
        scrolled + clientHeight * FOLLOWED.to - AXIS
      );
      if (start === null || clientWidth >= view.scrollWidth) {
        return;
      }
      const x = EDGE + start;
      const left = Math.min(
        x - clientWidth * STARTS.from,
        Math.max(x - clientWidth * STARTS.to, scrollLeft)
      );
      if (Math.abs(left - scrollLeft) >= 1) {
        view.scrollTo({ behavior, left });
      }
    },
    fit: (): void => {
      glideTo(1);
    },
    stop: (): void => {
      stopGlide?.();
      clearTimeout(rest);
    },
    wheel: (event: WheelEvent): void => {
      if (!(event.ctrlKey || event.metaKey)) {
        return;
      }
      event.preventDefault();
      const factor =
        event.deltaMode !== 0 || Math.abs(event.deltaY) >= NOTCH
          ? wheelZoomFactor(event)
          : smoothZoomFactor(event);
      byHand(factor, placeIn(event.currentTarget, event));
    },
    byHand,
    zoomIn: (): void => {
      glideTo(goal * ZOOM_STEP);
    },
    zoomOut: (): void => {
      glideTo(goal / ZOOM_STEP);
    },
  };
};

export type TimeZoom = ReturnType<typeof createZoom>;

/** Two fingers: how far apart they are, and what is between them. */
const pairOf = ({
  touches,
}: TouchEvent): (OnScreen & { gap: number }) | null => {
  const [one, other] = touches;
  return one && other && touches.length === 2
    ? {
        clientX: (one.clientX + other.clientX) / 2,
        clientY: (one.clientY + other.clientY) / 2,
        gap: Math.hypot(
          one.clientX - other.clientX,
          one.clientY - other.clientY
        ),
      }
    : null;
};

/** Two fingers on glass, reported as touches, since the page scrolls as well. */
const bindPinch = (view: HTMLElement, zoom: TimeZoom): (() => void) => {
  let gap: number | null = null;
  const start = (event: TouchEvent): void => {
    gap = pairOf(event)?.gap ?? null;
  };
  const move = (event: TouchEvent): void => {
    const pair = pairOf(event);
    if (!pair || !gap) {
      return;
    }
    event.preventDefault();
    zoom.byHand(pair.gap / gap, placeIn(view, pair));
    ({ gap } = pair);
  };
  view.addEventListener("touchstart", start, { passive: true });
  view.addEventListener("touchend", start, { passive: true });
  view.addEventListener("touchmove", move, { passive: false });
  return () => {
    view.removeEventListener("touchstart", start);
    view.removeEventListener("touchend", start);
    view.removeEventListener("touchmove", move);
  };
};

/** A mouse takes hold of the empty ground, as in the pictures of the tree. */
const bindDrag = (view: HTMLElement): (() => void) => {
  let last: Point | null = null;
  const down = (event: PointerEvent): void => {
    const isGround =
      event.target instanceof Element &&
      event.target.closest("a, button") === null;
    // A press on the scrollbar is one on the view, and beyond its inside.
    const { x, y } = placeIn(view, event);
    const isInside = x < view.clientWidth && y < view.clientHeight;
    if (
      event.pointerType === "mouse" &&
      event.button === 0 &&
      isGround &&
      isInside
    ) {
      last = { x: event.clientX, y: event.clientY };
      view.setPointerCapture(event.pointerId);
    }
  };
  const move = (event: PointerEvent): void => {
    if (last) {
      view.scrollBy({
        behavior: "instant",
        left: last.x - event.clientX,
        top: last.y - event.clientY,
      });
      last = { x: event.clientX, y: event.clientY };
    }
  };
  const up = (): void => {
    last = null;
  };
  view.addEventListener("pointerdown", down);
  view.addEventListener("pointermove", move);
  view.addEventListener("pointerup", up);
  view.addEventListener("pointercancel", up);
  return () => {
    view.removeEventListener("pointerdown", down);
    view.removeEventListener("pointermove", move);
    view.removeEventListener("pointerup", up);
    view.removeEventListener("pointercancel", up);
  };
};

/** The keys of every picture that zooms; the arrows scroll. */
const zoomKeys =
  ({ fit, zoomIn, zoomOut }: TimeZoom) =>
  (event: KeyboardEvent): void => {
    if (event.ctrlKey || event.metaKey || event.altKey) {
      return;
    }
    const run = { "+": zoomIn, "-": zoomOut, "0": fit, "=": zoomIn }[event.key];
    if (run) {
      event.preventDefault();
      run();
    }
  };

/**
 * The years follow the rows. Under a finger only once it rests: a phone
 * breaks off its own scrolling when a page moves it in between.
 */
const bindFollow = (view: HTMLElement, zoom: TimeZoom): (() => void) => {
  let rest: ReturnType<typeof setTimeout> | undefined;
  const scroll = (): void => {
    if (!globalThis.matchMedia("(pointer: coarse)").matches) {
      zoom.follow("instant");
      return;
    }
    clearTimeout(rest);
    rest = setTimeout(() => {
      zoom.follow(prefersReducedMotion() ? "instant" : "smooth");
    }, REST_MS);
  };
  view.addEventListener("scroll", scroll, { passive: true });
  return () => {
    clearTimeout(rest);
    view.removeEventListener("scroll", scroll);
  };
};

/** The zoom of the time, and how hand and keyboard change it. */
export const useTimeZoom = (
  scrollRef: RefObject<HTMLElement | null>,
  drawingRef: RefObject<HTMLElement | null>
): { controller: TimeZoom; zoom: number } => {
  const [zoom, setZoom] = useState(1);
  const controller = useMemo(() => createZoom(setZoom), []);
  useLayoutEffect((): (() => void) | undefined => {
    const view = scrollRef.current;
    const drawing = drawingRef.current;
    if (!view || !drawing) {
      return undefined;
    }
    controller.attach(view, drawing);
    const keydown = zoomKeys(controller);
    view.addEventListener("keydown", keydown);
    view.addEventListener("wheel", controller.wheel, { passive: false });
    const unbind = [
      bindTrackpadPinch(view, (factor, { x, y }) => {
        controller.byHand(factor, placeIn(view, { clientX: x, clientY: y }));
      }),
      bindPinch(view, controller),
      bindDrag(view),
      bindFollow(view, controller),
      controller.stop,
    ];
    return () => {
      view.removeEventListener("keydown", keydown);
      view.removeEventListener("wheel", controller.wheel);
      for (const stop of unbind) {
        stop();
      }
    };
  }, [scrollRef, drawingRef, controller]);
  return { controller, zoom };
};

/** Tells the zoom what is drawn now. Goes after the hook that has the rows. */
export const useDrawn = (
  controller: TimeZoom,
  layout: TimeLayout,
  axis: Scale
): void => {
  const last = useRef<TimeLayout | null>(null);
  useLayoutEffect(() => {
    if (last.current !== layout) {
      last.current = layout;
      controller.drawn({ axis, layout });
    }
  }, [controller, layout, axis]);
};
