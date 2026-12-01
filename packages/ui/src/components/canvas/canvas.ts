import {
  createController,
  createViewport,
  css,
  definePrimitive,
  live,
} from "@ui-sdk/core";
import type { CanvasRect, Viewport } from "@ui-sdk/core";

export type { CanvasRect } from "@ui-sdk/core";

export const GLIDE_MS = 240;
const DEFAULT_MIN_ZOOM = 0.1;
const DEFAULT_MAX_ZOOM = 4;
const DEFAULT_FIT_PADDING = 24;
const ZOOM_STEP = 1.25;
const PERCENT = 100;
const DRAG_THRESHOLD_PX = 4;

export interface CanvasController {
  /** Shows the whole `bounds`; later resizes keep it fitted until the user moves. */
  fit: (options?: { animate?: boolean }) => void;
  /** Moves the view by a distance in canvas units. */
  shift: (dx: number, dy: number, options?: { animate?: boolean }) => void;
  zoomIn: () => void;
  zoomOut: () => void;
}

export const createCanvasController = (): CanvasController =>
  createController<CanvasController>();

export interface CanvasOptions {
  /** The extent of the content, in canvas units. */
  bounds?: CanvasRect;
  minZoom?: number;
  maxZoom?: number;
  /** Fitting zooms in no further than this. */
  fitMaxZoom?: number;
  fitPadding?: number;
  zoomMessage?: (zoom: number) => string;
  /** A press on empty space that was not a drag. */
  onBackgroundPress?: () => void;
  controller?: CanvasController;
}

const EMPTY: CanvasRect = { bottom: 0, left: 0, right: 0, top: 0 };

interface ScreenPoint {
  x: number;
  y: number;
}

const far = (from: ScreenPoint, event: MouseEvent): boolean =>
  Math.hypot(event.clientX - from.x, event.clientY - from.y) >=
  DRAG_THRESHOLD_PX;

const reducedMotion = (): boolean =>
  globalThis.matchMedia?.("(prefers-reduced-motion: reduce)").matches ?? false;

const share = (part: number, whole: number): string =>
  `${whole === 0 ? 0 : (part / whole) * PERCENT}%`;

/**
 * A pannable, zoomable surface shared by every tree view. Content sits in
 * `world` in canvas units; `minimap` mirrors `bounds` and the visible part.
 */
export const canvas = definePrimitive({
  api: (context) => {
    let fitted = true;
    let glideTimer: ReturnType<typeof setTimeout> | undefined;
    context.onDestroy(() => {
      clearTimeout(glideTimer);
    });

    const bounds = (): CanvasRect => context.options().bounds ?? EMPTY;
    const viewport = createViewport(context, {
      key: "viewport",
      maxZoom: () => context.options().maxZoom ?? DEFAULT_MAX_ZOOM,
      message: (zoom) =>
        context.options().zoomMessage?.(zoom) ??
        `${Math.round(zoom * PERCENT)}%`,
      minZoom: () => context.options().minZoom ?? DEFAULT_MIN_ZOOM,
      set: (value, details) => {
        if (details.reason !== "imperative") {
          fitted = false;
        }
        context.store.set({ viewport: value });
        return true;
      },
      surface: () => context.element("root"),
    });

    /** Runs a programmatic move; the world's transform transitions meanwhile. */
    const glide = (move: () => void, animate: boolean | undefined): void => {
      const root = context.element("root");
      if (!root || !animate || reducedMotion()) {
        move();
        return;
      }
      root.dataset.gliding = "";
      move();
      clearTimeout(glideTimer);
      glideTimer = setTimeout(() => {
        delete root.dataset.gliding;
      }, GLIDE_MS);
    };

    const fitNow = (): void => {
      const box = bounds();
      if (box.right > box.left && box.bottom > box.top) {
        const { fitMaxZoom, fitPadding } = context.options();
        viewport.fit(box, {
          maxZoom: fitMaxZoom,
          padding: fitPadding ?? DEFAULT_FIT_PADDING,
        });
      }
    };

    const fit = (options?: { animate?: boolean }): void => {
      fitted = true;
      glide(fitNow, options?.animate);
    };

    const shift: CanvasController["shift"] = (dx, dy, options) => {
      const { zoom } = viewport.get();
      glide(() => {
        viewport.panBy(-dx * zoom, -dy * zoom);
      }, options?.animate);
    };

    const zoomBy = (factor: number): void => {
      fitted = false;
      glide(() => {
        viewport.zoomBy(factor);
      }, true);
    };

    /** Centres the view on a point of the minimap, given in client pixels. */
    const centreFromMinimap = (
      el: HTMLElement,
      clientX: number,
      clientY: number
    ): void => {
      const frame = context.element("root")?.getBoundingClientRect();
      const map = el.getBoundingClientRect();
      if (!frame || map.width === 0 || map.height === 0) {
        return;
      }
      const box = bounds();
      const x =
        box.left + ((clientX - map.left) / map.width) * (box.right - box.left);
      const y =
        box.top + ((clientY - map.top) / map.height) * (box.bottom - box.top);
      const { zoom } = viewport.get();
      fitted = false;
      viewport.setViewport({
        x: frame.width / 2 - x * zoom,
        y: frame.height / 2 - y * zoom,
        zoom,
      });
    };

    /** The visible part of the canvas as a box inside the minimap. */
    const minimapView = (state: { viewport: Viewport }): string => {
      const box = bounds();
      const width = box.right - box.left;
      const height = box.bottom - box.top;
      const frame = context.element("root");
      if (!frame || width <= 0 || height <= 0) {
        return css({ display: "none" });
      }
      const { x, y, zoom } = state.viewport;
      return css({
        height: share(frame.clientHeight / zoom, height),
        left: share(-x / zoom - box.left, width),
        position: "absolute",
        top: share(-y / zoom - box.top, height),
        width: share(frame.clientWidth / zoom, width),
      });
    };

    const api = {
      backgroundPress: () => {
        context.options().onBackgroundPress?.();
      },
      centreFromMinimap,
      fit,
      inWorld: (target: EventTarget | null): boolean =>
        target instanceof Node &&
        (context.element("world")?.contains(target) ?? false),
      minimapView,
      /** Re-applies the fit after the frame or the bounds changed size. */
      refit: () => {
        if (fitted) {
          fitNow();
        } else {
          context.store.set({ viewport: { ...viewport.get() } });
        }
      },
      shift,
      viewport,
      zoomIn: () => {
        zoomBy(ZOOM_STEP);
      },
      zoomOut: () => {
        zoomBy(1 / ZOOM_STEP);
      },
    };
    return api;
  },
  live: ["viewport"],
  name: "canvas",
  options: {
    bounds: "value",
    controller: "value",
    fitMaxZoom: "number",
    fitPadding: "number",
    maxZoom: "number",
    minZoom: "number",
    onBackgroundPress: "callback",
    zoomMessage: "callback",
  },
  slots: (slot) => ({
    minimap: slot({
      role: "img",
      attrs: () => ({
        style: css({ overflow: "hidden", "touch-action": "none" }),
      }),
      bind: (el, { api }) => {
        const move = (event: PointerEvent): void => {
          if (el.hasPointerCapture(event.pointerId)) {
            api.centreFromMinimap(el, event.clientX, event.clientY);
          }
        };
        const down = (event: PointerEvent): void => {
          el.setPointerCapture(event.pointerId);
          move(event);
        };
        el.addEventListener("pointerdown", down);
        el.addEventListener("pointermove", move);
        return () => {
          el.removeEventListener("pointerdown", down);
          el.removeEventListener("pointermove", move);
        };
      },
    }),
    "minimap-view": slot({
      live: live((state, { api }) => ({ style: api.minimapView(state) })),
    }),
    pane: slot({
      attrs: () => ({
        style: css({
          inset: "0",
          overflow: "scroll",
          "pointer-events": "none",
          position: "absolute",
          "scrollbar-width": "none",
          "touch-action": "none",
        }),
      }),
      bind: (el, { api }) => api.viewport.bindFindable(el),
    }),
    root: slot({
      attrs: () => ({
        style: css({
          overflow: "clip",
          "touch-action": "none",
          "user-select": "none",
        }),
        tabindex: "0",
      }),
      bind: (el, { api }) => {
        const observer = new ResizeObserver(() => {
          api.refit();
        });
        observer.observe(el);

        // A drag that starts on an item pans too, once it has gone far
        // enough to not be a press; the press it would end in is dropped.
        const pending = new Map<number, ScreenPoint>();
        let pressAt: ScreenPoint | null = null;
        let dragged = false;
        const down = (event: PointerEvent): void => {
          dragged = false;
          pressAt = null;
          if (event.pointerType === "mouse" && event.button !== 0) {
            return;
          }
          const at = { x: event.clientX, y: event.clientY };
          if (event.target === el) {
            pressAt = at;
            api.viewport.pointerdown(event);
          } else if (api.inWorld(event.target)) {
            pending.set(event.pointerId, at);
          }
        };
        const move = (event: PointerEvent): void => {
          const from = pending.get(event.pointerId);
          if (from && far(from, event)) {
            pending.delete(event.pointerId);
            dragged = true;
            // The viewport starts a drag from a press, not from a move.
            api.viewport.pointerdown(
              new PointerEvent("pointerdown", {
                button: 0,
                buttons: 1,
                clientX: event.clientX,
                clientY: event.clientY,
                isPrimary: event.isPrimary,
                pointerId: event.pointerId,
                pointerType: event.pointerType,
              })
            );
          }
        };
        const release = (event: PointerEvent): void => {
          pending.delete(event.pointerId);
        };
        const click = (event: MouseEvent): void => {
          if (dragged) {
            dragged = false;
            event.stopPropagation();
            event.preventDefault();
          } else if (event.target === el && pressAt && !far(pressAt, event)) {
            api.backgroundPress();
          }
        };
        el.addEventListener("pointerdown", down);
        el.addEventListener("pointermove", move);
        el.addEventListener("pointerup", release);
        el.addEventListener("pointercancel", release);
        el.addEventListener("click", click, true);
        return () => {
          observer.disconnect();
          el.removeEventListener("pointerdown", down);
          el.removeEventListener("pointermove", move);
          el.removeEventListener("pointerup", release);
          el.removeEventListener("pointercancel", release);
          el.removeEventListener("click", click, true);
        };
      },
      on: {
        keydown: (event, { el, api }) => {
          if (event.target === el) {
            api.viewport.keydown(event);
          }
        },
        wheel: (event, { api }) => {
          api.viewport.wheel(event);
        },
      },
    }),
    world: slot({
      attrs: () => ({
        style: css({
          left: "0",
          "pointer-events": "auto",
          position: "absolute",
          top: "0",
        }),
      }),
      live: live((state, { api }) => ({ style: api.viewport.style(state) })),
    }),
  }),
  state: (_options: CanvasOptions) => ({
    viewport: { x: 0, y: 0, zoom: 1 },
  }),
});
