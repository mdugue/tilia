import {
  bindDrag,
  createController,
  createViewport,
  css,
  definePrimitive,
  dragThreshold,
  live,
} from "@ui-sdk/core";
import type { CanvasRect, Viewport } from "@ui-sdk/core";

const DEFAULT_MIN_ZOOM = 0.1;
const DEFAULT_MAX_ZOOM = 4;
const FIT_PADDING = 24;
const ZOOM_STEP = 1.25;
const PERCENT = 100;

export interface CanvasController {
  /** Glides to show the whole `bounds`. */
  fit: () => void;
  /** Glides the view by a distance in canvas units. */
  shift: (dx: number, dy: number) => void;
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
  /** What screen readers hear after a zoom key. */
  zoomMessage?: (percent: number) => string;
  /** A press on empty space that was not a drag. */
  onBackgroundPress?: () => void;
  controller?: CanvasController;
}

interface CanvasState {
  viewport: Viewport;
  bounds: CanvasRect;
  frame: { width: number; height: number };
  /** A move made from code is under way: the world's transform transitions. */
  gliding: boolean;
}

interface ScreenPoint {
  x: number;
  y: number;
}

const isDrag = (from: ScreenPoint, event: MouseEvent): boolean =>
  Math.hypot(event.clientX - from.x, event.clientY - from.y) >= dragThreshold;

const share = (part: number, whole: number): string =>
  `${(part / whole) * PERCENT}%`;

/** The visible part of the canvas as a box inside the minimap. */
const minimapView = ({ viewport, bounds, frame }: CanvasState): string => {
  const width = bounds.right - bounds.left;
  const height = bounds.bottom - bounds.top;
  if (width <= 0 || height <= 0) {
    return css({ display: "none" });
  }
  const { x, y, zoom } = viewport;
  return css({
    height: share(frame.height / zoom, height),
    left: share(-x / zoom - bounds.left, width),
    top: share(-y / zoom - bounds.top, height),
    width: share(frame.width / zoom, width),
  });
};

/**
 * A pannable, zoomable surface shared by every tree view. Content sits in
 * `world` in canvas units; `minimap` mirrors `bounds` and the visible part.
 */
export const canvas = definePrimitive({
  api: (context) => {
    // The view is fitted once, as soon as the frame has a size. Later
    // resizes leave it alone, so nothing moves under the pointer when a
    // side panel opens.
    let placed = false;

    const viewport = createViewport(context, {
      key: "viewport",
      maxZoom: () => context.options().maxZoom ?? DEFAULT_MAX_ZOOM,
      message: (zoom) =>
        context.options().zoomMessage?.(Math.round(zoom * PERCENT)) ?? "",
      minZoom: () => context.options().minZoom ?? DEFAULT_MIN_ZOOM,
      set: (value, details) => {
        const byUser = details.reason !== "imperative";
        context.store.set(
          byUser ? { gliding: false, viewport: value } : { viewport: value }
        );
        return true;
      },
      surface: () => context.element("root"),
    });

    const glide = (move: () => void): void => {
      const before = viewport.get();
      context.store.set({ gliding: true });
      move();
      const after = viewport.get();
      // Nothing moved, so no transition will end and clear the flag.
      if (
        before.x === after.x &&
        before.y === after.y &&
        before.zoom === after.zoom
      ) {
        context.store.set({ gliding: false });
      }
    };

    const fitNow = (): void => {
      const { bounds } = context.store.get();
      if (bounds.right > bounds.left && bounds.bottom > bounds.top) {
        viewport.fit(bounds, {
          maxZoom: context.options().fitMaxZoom,
          padding: FIT_PADDING,
        });
      }
    };

    const zoomBy = (factor: number): void => {
      glide(() => {
        viewport.zoomBy(factor);
      });
    };

    return {
      backgroundPress: () => {
        context.options().onBackgroundPress?.();
      },
      /** Centres the view on a point of the minimap, given in client pixels. */
      centreFromMinimap: (el: HTMLElement, at: ScreenPoint): void => {
        const map = el.getBoundingClientRect();
        const { bounds, frame, viewport: current } = context.store.get();
        if (map.width === 0 || map.height === 0) {
          return;
        }
        const x =
          bounds.left +
          ((at.x - map.left) / map.width) * (bounds.right - bounds.left);
        const y =
          bounds.top +
          ((at.y - map.top) / map.height) * (bounds.bottom - bounds.top);
        viewport.setViewport(
          {
            x: frame.width / 2 - x * current.zoom,
            y: frame.height / 2 - y * current.zoom,
            zoom: current.zoom,
          },
          { reason: "drag" }
        );
      },
      fit: () => {
        glide(fitNow);
      },
      inWorld: (target: EventTarget | null): boolean =>
        target instanceof Node &&
        (context.element("world")?.contains(target) ?? false),
      resize: (width: number, height: number): void => {
        context.store.set({ frame: { height, width } });
        if (!placed && width > 0 && height > 0) {
          placed = true;
          fitNow();
        }
      },
      settle: () => {
        context.store.set({ gliding: false });
      },
      shift: (dx: number, dy: number): void => {
        const { zoom } = viewport.get();
        glide(() => {
          viewport.panBy(-dx * zoom, -dy * zoom);
        });
      },
      viewport,
      zoomIn: () => {
        zoomBy(ZOOM_STEP);
      },
      zoomOut: () => {
        zoomBy(1 / ZOOM_STEP);
      },
    };
  },
  live: ["viewport", "bounds", "frame", "gliding"],
  name: "canvas",
  options: {
    bounds: "value",
    controller: "value",
    fitMaxZoom: "number",
    maxZoom: "number",
    minZoom: "number",
    onBackgroundPress: "callback",
    zoomMessage: "action",
  },
  slots: (slot) => ({
    minimap: slot({
      // A pointer shortcut only: the canvas keys reach every place.
      attrs: () => ({
        "aria-hidden": "true",
        style: css({ "touch-action": "none" }),
      }),
      on: {
        pointerdown: (event, { el, api }) => {
          if (!el) {
            return;
          }
          api.centreFromMinimap(el, { x: event.clientX, y: event.clientY });
          bindDrag(el, event, {
            onEnd: () => {
              // The last move already placed the view.
            },
            onMove: (sample) => {
              api.centreFromMinimap(el, sample);
            },
          });
        },
      },
    }),
    "minimap-view": slot({
      live: live((state) => ({ style: minimapView(state) })),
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
        const observer = new ResizeObserver(([entry]) => {
          if (entry) {
            api.resize(entry.contentRect.width, entry.contentRect.height);
          }
        });
        observer.observe(el);

        // A press on empty space pans at once. A press on an item pans once
        // it has moved far enough to be a drag; the viewport only starts
        // from a press (and needs every finger for a pinch), so it gets one
        // made from that move, and the click the drag ends in is dropped.
        const waiting = new Map<number, ScreenPoint>();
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
            waiting.set(event.pointerId, at);
          }
        };
        const move = (event: PointerEvent): void => {
          const from = waiting.get(event.pointerId);
          if (from && isDrag(from, event)) {
            waiting.delete(event.pointerId);
            dragged = true;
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
          waiting.delete(event.pointerId);
          // The click of this release comes first; a drag that ends
          // without one must not swallow a later press.
          setTimeout(() => {
            dragged = false;
          }, 0);
        };
        const click = (event: MouseEvent): void => {
          if (dragged) {
            dragged = false;
            event.stopPropagation();
            event.preventDefault();
          } else if (
            event.target === el &&
            pressAt &&
            !isDrag(pressAt, event)
          ) {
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
      role: "group",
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
      live: live((state, { api }) => ({
        "data-gliding": state.gliding ? "" : undefined,
        style: api.viewport.style(state),
      })),
      on: {
        transitionend: (event, { el, api }) => {
          if (event.target === el) {
            api.settle();
          }
        },
      },
    }),
  }),
  state: (options: CanvasOptions): CanvasState => ({
    bounds: options.bounds ?? { bottom: 0, left: 0, right: 0, top: 0 },
    frame: { height: 0, width: 0 },
    gliding: false,
    viewport: { x: 0, y: 0, zoom: 1 },
  }),
  sync: (options) => (options.bounds ? { bounds: options.bounds } : {}),
});
