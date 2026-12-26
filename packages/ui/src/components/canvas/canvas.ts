import {
  announce,
  bindDrag,
  createController,
  createRovingFocus,
  createViewport,
  css,
  definePrimitive,
  dragThreshold,
  live,
  spatialMove,
} from "@ui-sdk/core";
import type { CanvasRect, Viewport } from "@ui-sdk/core";

import {
  coastStep,
  keepAtEdges,
  keepInView,
  releaseVelocity,
  rowStep,
  smoothZoomFactor,
  wheelSource,
  wheelZoomFactor,
} from "./gestures";
import type { DragSample, Velocity, WheelMemory } from "./gestures";
import {
  closeView,
  homeView,
  freeFrame,
  homeZoom,
  inFrame,
  keepIn,
  sameRect,
  startView,
  zoomToFit,
} from "./placement";
import type { FreeFrame, OpeningZoom } from "./placement";
import { bindTrackpadPinch } from "./trackpad-pinch";
import { ZOOM_STEP } from "./zoom-step";

const DEFAULT_MIN_ZOOM = 0.1;
const DEFAULT_MAX_ZOOM = 4;
/** Room left around what is shown whole, on every side. */
const FIT_PADDING = 24;
/** Room kept around a revealed box, clear of the chrome at the edges. */
const REVEAL_PADDING = 56;
/** A double press on a picture brings it close enough to read at once. */
const PICTURE_PRESS_ZOOM = 2.5;
/** Let go this much smaller than whole, a picture is left (`onZoomedOut`). */
const LEFT_BELOW = 0.65;
/** A zoom this near to the whole picture is the whole picture. */
const WHOLE_SLACK = 1.001;
/** Going home ends at a zoom at which the person can be read. */
const HOME_ZOOM = { max: 1, min: 0.75 } as const;
/** The same for a view that opens, unless its content says otherwise. */
const OPENING_ZOOM: OpeningZoom = { around: 0.75, whole: 0.75 };
/** A picture of the whole gets a little smaller than whole, and no more. */
const WHOLE_LEAST = 0.8;
/** Samples of a drag kept to tell how fast it is let go. */
const DRAG_MEMORY = 8;
const PERCENT = 100;
/** How far an arrow key moves a picture, as a share of the frame. */
const KEY_PAN = 0.2;
/** Where each arrow key looks: the picture itself moves the other way. */
const PAN_KEYS: ReadonlyMap<string, ScreenPoint> = new Map([
  ["ArrowDown", { x: 0, y: -1 }],
  ["ArrowLeft", { x: 1, y: 0 }],
  ["ArrowRight", { x: -1, y: 0 }],
  ["ArrowUp", { x: 0, y: 1 }],
]);
const ZOOM_KEYS: ReadonlySet<string> = new Set(["+", "=", "-", "_", "0"]);

/** What the frame shows, in canvas units. */
export interface CanvasView extends CanvasRect {
  zoom: number;
}

export interface CanvasController {
  /** Glides to show the whole `bounds`. */
  fit: () => void;
  /**
   * Glides to where a view starts: the whole `bounds`, unless they are too
   * large to be read at that size (a big tree, a phone). Then it starts
   * with the `home` box whole, at a size at which the person can be read
   * where the box fits at it, and fills the rest of the frame with content
   * (`startView`): a tree that grows to one side has its person at the edge.
   */
  start: () => void;
  /** The same at once, for a picture that moves its own parts there. */
  place: () => void;
  /**
   * What the frame shows this very moment, also while a glide is under way;
   * `x` and `y` are where the picture's origin is in the frame, in pixels.
   */
  view: () => CanvasView & ScreenPoint;
  /** Glides to the `home` box, if the canvas has one. */
  home: () => void;
  /**
   * Moves the view at once by a distance in canvas units: what moved that
   * far in a new layout stays where it was on screen. Returns how far the
   * view went, which is less where it stops at the edge of its content.
   */
  hold: (dx: number, dy: number) => ScreenPoint;
  /** Glides the least distance that shows a box, if it fits the frame. */
  reveal: (rect: CanvasRect) => void;
  /**
   * Glides to a box in the middle of the frame, close enough to read it:
   * at `zoom`, or as near as the view already is.
   */
  show: (rect: CanvasRect, zoom: number) => void;
  zoomIn: () => void;
  zoomOut: () => void;
}

export const createCanvasController = (): CanvasController =>
  createController<CanvasController>();

export interface CanvasOptions {
  /** The extent of the content, in canvas units. */
  bounds: CanvasRect;
  /** What the view is built around, in canvas units: Home goes there. */
  home?: CanvasRect;
  /** Home and who belongs to it: a view that cannot open whole shows them. */
  near?: CanvasRect;
  minZoom?: number;
  maxZoom?: number;
  /** Fitting zooms in no further than this. */
  fitMaxZoom?: number;
  /** The room left around what is shown whole, in pixels. */
  fitPadding?: number;
  /** What screen readers hear after a zoom key. */
  zoomMessage: (percent: number) => string;
  /** From which zoom on it opens whole, and how close it does else. */
  opening?: OpeningZoom;
  /**
   * What lies over the canvas, such as a card or the tools of a phone. What
   * is shown whole, or gone to, finds its place beside it.
   */
  covers?: () => readonly Element[];
  /**
   * What the buttons and keys hold in its place as they zoom, in canvas
   * units, for the middle of what is in view: they go nearer to somebody,
   * not into the empty room between them.
   */
  zoomAround?: (view: CanvasView) => CanvasRect | null;
  /** A press on empty space that was not a drag. */
  onBackgroundPress?: () => void;
  /**
   * A press on the world that was not a drag, and where it was on screen:
   * for a picture whose parts are not items (the poster).
   */
  onWorldPress?: (target: Element, at: ScreenPoint) => void;
  /**
   * A finger resting on something in the world: touch has no hover, so
   * this is where a preview opens. `true` says the hold did something:
   * then the press that ends it does nothing more.
   */
  onHold?: (target: Element) => boolean;
  /**
   * Every scroll zooms, also two fingers on a trackpad, whatever `scroll`
   * says, and the pointer is a hand that pans: for a picture to look at,
   * where nothing is clicked.
   */
  wheelZooms?: boolean;
  /**
   * One picture in its frame (a scan, a photo): never smaller than whole,
   * and without empty room at an edge once it is larger. While it shows
   * whole there is nothing to move, so a finger or a scroll that does not
   * zoom moves the page; a double press goes close and back.
   */
  picture?: boolean;
  /**
   * Where an arrow key leads from the item with this `value`, for a picture
   * whose order is not where its items stand (the generations of a chart):
   * the `value` of the item to go to, the item's own to stay, `undefined`
   * to leave the key to the nearest item that way.
   */
  itemMove?: (event: KeyboardEvent, from: string) => string | undefined;
  /**
   * The canvas has the screen to itself. On the way there and back, and when
   * the screen is turned meanwhile, the view goes along with its frame:
   * where it stood as it was laid (whole, at its start) it is laid anew,
   * otherwise what was in the middle stays there.
   */
  full?: boolean;
  /**
   * The view opens with everything in it, however small that is: for a
   * picture of the whole, where a person to read is not the point.
   */
  startsWhole?: boolean;
  /**
   * Told what the frame shows, with every move and from the first size on:
   * for a picture that shows more of a person the closer they are. While the
   * view glides it is where the glide ends.
   */
  onView?: (view: CanvasView) => void;
  /**
   * Somebody goes on zooming out though all of the picture is in view: there
   * is a larger one to go to. Told once the hand rests, so that the picture
   * does not change under it.
   */
  onZoomedOut?: () => void;
  controller?: CanvasController;
  /**
   * What scrolling does: `auto` zooms with a mouse wheel and pans with a
   * trackpad (`wheelSource`); `zoom` and `pan` do so whatever the device.
   */
  scroll?: CanvasScroll;
}

export type CanvasScroll = "auto" | "zoom" | "pan";

export interface CanvasState {
  viewport: Viewport;
  bounds: CanvasRect;
  frame: { width: number; height: number };
  /** A move made from code is under way: the world's transform transitions. */
  gliding: boolean;
  /** The item that holds the canvas's tab stop. */
  focused: string | null;
  /** Whether the canvas has items: then one of them is the tab stop. */
  hasItems: boolean;
  /**
   * The hand is moving the view: a surface of `wheelZooms` keeps its picture
   * as it is until the hand rests, then draws it sharp once.
   */
  moving: boolean;
  /** A `picture` shows whole, so only zooming moves it. */
  whole: boolean;
}

/** Something on the canvas that can take the focus. */
export interface ItemProps {
  value: string;
  /** What the view is built around: focus starts here and Home returns. */
  lead?: boolean;
  /**
   * The `value` of the item this one is a handle of. The arrow keys reach
   * it from that item only, so handles do not stand between two persons.
   */
  of?: string;
}

export interface ScreenPoint {
  x: number;
  y: number;
}

export const prefersReducedMotion = (): boolean =>
  globalThis.matchMedia?.("(prefers-reduced-motion: reduce)").matches ?? false;

/**
 * How long a finger rests before it counts as a hold: a little longer than
 * the systems take for their own long press, so a context menu comes first.
 */
const HOLD_TIME = 600;
/**
 * After the full view ends, the frame changes once more, or several times
 * while the system gives the screen back: this long the view follows, in ms.
 */
const FOLLOW_TIME = 2000;
/** A hand that stopped moving the view this long has let it rest, in ms. */
const REST_TIME = 160;

const centreOf = (el: Element): ScreenPoint => {
  const box = el.getBoundingClientRect();
  return { x: (box.left + box.right) / 2, y: (box.top + box.bottom) / 2 };
};

/**
 * Enter or Space on an item that is a button by its role alone (SVG has
 * no button element): the browser presses only a real one.
 */
const pressesByKey = (event: KeyboardEvent, el: Element): boolean =>
  (event.key === "Enter" || event.key === " ") &&
  el.getAttribute("role") === "button" &&
  !(el instanceof HTMLButtonElement);

const isDrag = (from: ScreenPoint, event: MouseEvent): boolean =>
  Math.hypot(event.clientX - from.x, event.clientY - from.y) >= dragThreshold;

/** What a frame shows of the canvas. */
/** How far from the edge somebody stays whom the buttons hold. */
const HELD_PADDING = 16;

const viewOf = (
  frame: CanvasState["frame"],
  { x, y, zoom }: Viewport
): CanvasView => ({
  bottom: (frame.height - y) / zoom,
  left: -x / zoom,
  right: (frame.width - x) / zoom,
  top: -y / zoom,
  zoom,
});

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

/** Whether everything in `bounds` is on screen: a map of it would add nothing. */
const showsAll = ({ viewport, bounds, frame }: CanvasState): boolean => {
  const { x, y, zoom } = viewport;
  return (
    -x / zoom <= bounds.left &&
    -y / zoom <= bounds.top &&
    (frame.width - x) / zoom >= bounds.right &&
    (frame.height - y) / zoom >= bounds.bottom
  );
};

/**
 * Keeps the content in sight: it fills at least half of the frame along
 * each axis, or shows whole when it is smaller than that. So a drag, a
 * flick or a wheel cannot push everything out of the window.
 */
const overContent = (
  { x, y, zoom }: Viewport,
  { bounds, frame }: CanvasState,
  keep: typeof keepInView
): Viewport => {
  const empty = bounds.right <= bounds.left || bounds.bottom <= bounds.top;
  if (empty || frame.width === 0 || frame.height === 0) {
    return { x, y, zoom };
  }
  return {
    x: keep(x, bounds.left * zoom, bounds.right * zoom, frame.width),
    y: keep(y, bounds.top * zoom, bounds.bottom * zoom, frame.height),
    zoom,
  };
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
    /** How the view was laid, as long as no hand has moved it since. */
    let laid: (() => void) | null = null;
    /** Where the frame's corner is on the screen. */
    let corner: ScreenPoint = { x: 0, y: 0 };
    let wasFull = false;
    let followsUntil = 0;
    // A drag that is let go while moving runs out; these follow it.
    let dragTrail: DragSample[] = [];
    let coasting = 0;
    let lastWheel: WheelMemory | null = null;

    // While the hand moves the view, the picture is moved as it is; it is
    // drawn sharp again once the hand has rested this long.
    let resting = 0;
    const rest = (): void => {
      if (!context.store.get().moving) {
        context.store.set({ moving: true });
      }
      clearTimeout(resting);
      resting = window.setTimeout(() => {
        context.store.set({ moving: false });
      }, REST_TIME);
    };
    context.onDestroy(() => {
      clearTimeout(resting);
    });

    const stopCoast = (): void => {
      cancelAnimationFrame(coasting);
      coasting = 0;
    };
    context.onDestroy(stopCoast);

    const fitPadding = (): number =>
      context.options().fitPadding ?? FIT_PADDING;
    const isPicture = (): boolean => context.options().picture === true;
    /** The part of the frame that is free for this content. */
    const freeFor = (content: CanvasRect): FreeFrame => {
      const { frame } = context.store.get();
      const root = context.element("root")?.getBoundingClientRect();
      const covers = root ? (context.options().covers?.() ?? []) : [];
      const rects = covers
        .map((cover) => cover.getBoundingClientRect())
        .filter(({ height, width }) => height > 0 && width > 0)
        .map(({ bottom, left, right, top }) => ({
          bottom: bottom - (root?.top ?? 0),
          left: left - (root?.left ?? 0),
          right: right - (root?.left ?? 0),
          top: top - (root?.top ?? 0),
        }));
      return freeFrame(frame, rects, content, fitPadding());
    };
    /** The zoom at which a picture shows whole: it never gets smaller. */
    const wholeZoom = (): number => {
      const { bounds } = context.store.get();
      const frame = freeFor(bounds);
      return Math.min(
        context.options().fitMaxZoom ?? 1,
        Math.max(zoomToFit(bounds, frame, fitPadding()), Number.EPSILON)
      );
    };

    let leaving = 0;
    context.onDestroy(() => {
      clearTimeout(leaving);
    });
    /** Tells of a picture that was zoomed out of, once the hand rests. */
    const watchOut = (): void => {
      clearTimeout(leaving);
      leaving = window.setTimeout(() => {
        const { zoom } = context.store.get().viewport;
        if (zoom < wholeZoom() * LEFT_BELOW) {
          context.options().onZoomedOut?.();
        }
      }, REST_TIME);
    };

    /** Puts the view where the content allows it. */
    const place = (value: Viewport): void => {
      const kept = overContent(
        value,
        context.store.get(),
        isPicture() ? keepAtEdges : keepInView
      );
      const whole = isPicture() && kept.zoom <= wholeZoom() * WHOLE_SLACK;
      if (whole !== context.store.get().whole) {
        context.store.set({ whole });
      }
      context.store.set({ viewport: kept });
    };

    const viewport = createViewport(context, {
      key: "viewport",
      maxZoom: () => context.options().maxZoom ?? DEFAULT_MAX_ZOOM,
      message: (zoom) =>
        context.options().zoomMessage(Math.round(zoom * PERCENT)),
      minZoom: () => {
        const { minZoom, startsWhole } = context.options();
        if (isPicture()) {
          return wholeZoom();
        }
        return startsWhole && minZoom === undefined
          ? wholeZoom() * WHOLE_LEAST
          : (minZoom ?? DEFAULT_MIN_ZOOM);
      },
      set: (value, details) => {
        const byUser = details.reason !== "imperative";
        if (details.reason === "drag" && coasting === 0) {
          dragTrail = [
            ...dragTrail.slice(1 - DRAG_MEMORY),
            { time: performance.now(), x: value.x, y: value.y },
          ];
        } else if (details.reason !== "drag") {
          dragTrail = [];
        }
        if (byUser) {
          laid = null;
          context.store.set({ gliding: false });
          watchOut();
        }
        place(value);
        // Only a surface of `wheelZooms` keeps its picture while it moves.
        if (byUser && context.options().wheelZooms === true) {
          rest();
        }
        return true;
      },
      surface: () => context.element("root"),
    });

    // Tab enters the canvas once, on the item last focused or the one the
    // view is built around. Left and right go to the nearest item that
    // way, up and down row by row (`rowStep`), unless the view leads the
    // arrows itself (`itemMove`).
    const nearest = spatialMove();
    const roving = createRovingFocus<CanvasState, ItemProps>(context, {
      key: "focused",
      move: (event, moveContext) => {
        if (event.key === "Home" || event.key === "End") {
          return moveContext.items.find((item) => item.props.lead)?.key;
        }
        const { from } = moveContext;
        const own = from.props.value;
        const chosen = context.options().itemMove?.(event, own);
        if (chosen !== undefined) {
          // An item that is not there keeps the focus where it is.
          return (
            moveContext.items.find((item) => item.props.value === chosen)
              ?.key ?? from.key
          );
        }
        // A handle is a stop only next to the item it belongs to: from
        // anywhere else the arrows go past it, to the next person or union.
        const items = moveContext.items.filter(
          (item) =>
            item.key !== from.key &&
            (item.props.of === undefined || item.props.of === own)
        );
        const vertical = event.key === "ArrowUp" || event.key === "ArrowDown";
        if (!vertical || event.altKey || event.ctrlKey || event.metaKey) {
          return nearest(event, { ...moveContext, items });
        }
        return rowStep(
          centreOf(from.el),
          items.map((item) => ({ key: item.key, ...centreOf(item.el) })),
          event.key === "ArrowDown"
        );
      },
      onItemsChange: () => {
        context.store.set({ hasItems: roving.items().length > 0 });
      },
      preferred: (item) => item.props.lead === true,
      slot: "item",
    });

    const inWorld = (target: EventTarget | null): boolean =>
      target instanceof Node &&
      (context.element("world")?.contains(target) ?? false);

    const glide = (move: () => void): void => {
      stopCoast();
      // A glide starts from the style the browser last worked out. Reading
      // the box makes that the view as it is now, also after a `hold` that
      // has not been painted yet.
      context.element("world")?.getBoundingClientRect();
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
        const free = freeFor(bounds);
        const padding = fitPadding();
        const zoom = Math.min(
          context.options().fitMaxZoom ??
            context.options().maxZoom ??
            DEFAULT_MAX_ZOOM,
          zoomToFit(bounds, free, padding)
        );
        viewport.setViewport(
          inFrame(homeView(bounds, bounds, free, zoom, padding), free)
        );
      }
    };

    const centreOnHome = (): void => {
      const { home } = context.options();
      if (!home) {
        return;
      }
      const { bounds } = context.store.get();
      const free = freeFor(home);
      const zoom = homeZoom(
        home,
        free,
        viewport.get().zoom,
        HOME_ZOOM,
        fitPadding(),
        { minZoom: context.options().minZoom ?? DEFAULT_MIN_ZOOM }
      );
      viewport.setViewport(
        inFrame(homeView(bounds, home, free, zoom, fitPadding()), free)
      );
    };

    const startNow = (): void => {
      const { bounds } = context.store.get();
      const frame = freeFor(bounds);
      const options = context.options();
      if (options.startsWhole === true) {
        fitNow();
        return;
      }
      const start = startView({
        bounds,
        fitMaxZoom: options.fitMaxZoom ?? options.maxZoom ?? DEFAULT_MAX_ZOOM,
        frame,
        home: options.home,
        near: options.near,
        minZoom: options.minZoom ?? DEFAULT_MIN_ZOOM,
        opening: options.opening ?? OPENING_ZOOM,
        padding: fitPadding(),
      });
      if (start) {
        viewport.setViewport(inFrame(start, frame));
      } else {
        fitNow();
      }
    };

    // A picture that takes another size (one that fills its frame) stays
    // whole if it was.
    let fitted = context.store.get().bounds;
    context.onDestroy(
      context.store.subscribe(() => {
        const { bounds, whole } = context.store.get();
        const same = sameRect(bounds, fitted);
        fitted = bounds;
        if (!same && placed && whole && isPicture()) {
          fitNow();
        }
      })
    );

    let shown: Pick<CanvasState, "frame" | "viewport"> | null = null;
    context.onDestroy(
      context.store.subscribe(() => {
        const { frame, viewport: view } = context.store.get();
        const same = shown?.viewport === view && shown.frame === frame;
        if (same || !placed || frame.width === 0 || frame.height === 0) {
          return;
        }
        shown = { frame, viewport: view };
        context.options().onView?.(viewOf(frame, view));
      })
    );

    const lay = (how: () => void): void => {
      laid = how;
      how();
    };

    /** Whether the view goes along with its frame now (`full`). */
    const follows = (): boolean => {
      const full = context.options().full === true;
      const now = performance.now();
      if (full !== wasFull) {
        wasFull = full;
        followsUntil = now + FOLLOW_TIME;
      }
      return full || now < followsUntil;
    };

    /**
     * The frame is another one: the content first stays where it was on the
     * screen, then glides to its place in the new frame.
     */
    const followFrame = (
      before: CanvasState["frame"],
      moved: ScreenPoint
    ): void => {
      const { frame, gliding } = context.store.get();
      const now = viewport.get();
      if (!gliding) {
        place({ ...now, x: now.x - moved.x, y: now.y - moved.y });
      }
      glide(
        laid ??
          (() => {
            viewport.setViewport({
              x: now.x + (frame.width - before.width) / 2,
              y: now.y + (frame.height - before.height) / 2,
              zoom: now.zoom,
            });
          })
      );
    };

    const zoomBy = (factor: number, at?: ScreenPoint): void => {
      laid = null;
      glide(() => {
        viewport.zoomBy(factor, at);
      });
      watchOut();
    };

    /**
     * A button or a key holds somebody in their place, and brings them in
     * whole where they would grow over the edge.
     */
    const zoomHeld = (factor: number): void => {
      const { frame, viewport: view } = context.store.get();
      const root = context.element("root")?.getBoundingClientRect();
      const held = context.options().zoomAround?.(viewOf(frame, view));
      if (!(root && held)) {
        zoomBy(factor);
        return;
      }
      const x = (held.left + held.right) / 2;
      const y = (held.top + held.bottom) / 2;
      laid = null;
      glide(() => {
        viewport.zoomBy(factor, {
          x: root.left + x * view.zoom + view.x,
          y: root.top + y * view.zoom + view.y,
        });
        viewport.setViewport(
          keepIn(viewport.get(), held, freeFor(held), HELD_PADDING)
        );
      });
      watchOut();
    };

    const coast = (velocity: Velocity): void => {
      let speed: Velocity | null = velocity;
      let before = performance.now();
      const frame = (now: number): void => {
        if (!speed) {
          coasting = 0;
          return;
        }
        // The first frame can carry a time from before the throw.
        const step = coastStep(speed, Math.max(0, now - before));
        before = now;
        speed = step.velocity;
        viewport.panBy(step.dx, step.dy, { reason: "drag" });
        coasting = requestAnimationFrame(frame);
      };
      coasting = requestAnimationFrame(frame);
    };

    const zoomIn = (): void => {
      zoomHeld(ZOOM_STEP);
    };
    const zoomOut = (): void => {
      const { onZoomedOut } = context.options();
      const isWhole = viewport.get().zoom <= wholeZoom() * WHOLE_SLACK;
      if (onZoomedOut && isWhole) {
        onZoomedOut();
        return;
      }
      zoomHeld(1 / ZOOM_STEP);
    };
    const fit = (): void => {
      glide(() => {
        lay(fitNow);
      });
    };
    /** The keys of the buttons; a picture has its own (`viewport.keydown`). */
    const byKey: Partial<Record<string, () => void>> = {
      "+": zoomIn,
      "-": zoomOut,
      "0": fit,
      "=": zoomIn,
      _: zoomOut,
    };

    return {
      heldOn: (target: Element): boolean =>
        context.options().onHold?.(target) === true,
      backgroundPress: () => {
        context.options().onBackgroundPress?.();
      },
      worldPress: (event: MouseEvent): void => {
        if (event.target instanceof Element && inWorld(event.target)) {
          context.options().onWorldPress?.(event.target, {
            x: event.clientX,
            y: event.clientY,
          });
        }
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
        // Placed, not thrown: letting go of the minimap does not run out.
        dragTrail = [];
      },
      fit,
      start: () => {
        glide(() => {
          lay(startNow);
        });
      },
      place: () => {
        stopCoast();
        context.store.set({ gliding: false });
        lay(startNow);
      },
      view: () => {
        const { frame, gliding } = context.store.get();
        const world = context.element("world");
        const at = { ...viewport.get() };
        if (gliding && world) {
          const now = new DOMMatrix(getComputedStyle(world).transform);
          at.x = now.e;
          at.y = now.f;
          at.zoom = now.a;
        }
        return {
          ...at,
          bottom: (frame.height - at.y) / at.zoom,
          left: -at.x / at.zoom,
          right: (frame.width - at.x) / at.zoom,
          top: -at.y / at.zoom,
        };
      },
      /** A press takes hold of the view: whatever still moved it stops. */
      grab: (): void => {
        stopCoast();
        dragTrail = [];
      },
      home: (): void => {
        const { home } = context.options();
        if (!home) {
          return;
        }
        glide(() => {
          lay(centreOnHome);
        });
      },
      /** A drag let go while still moving runs out instead of stopping dead. */
      letGo: (): void => {
        const velocity = releaseVelocity(dragTrail, performance.now());
        dragTrail = [];
        if (velocity && !prefersReducedMotion()) {
          coast(velocity);
        }
      },
      hold: (dx: number, dy: number): ScreenPoint => {
        stopCoast();
        laid = null;
        const before = viewport.get();
        context.store.set({ gliding: false });
        viewport.panBy(-dx * before.zoom, -dy * before.zoom);
        const after = viewport.get();
        return {
          x: (before.x - after.x) / before.zoom,
          y: (before.y - after.y) / before.zoom,
        };
      },
      /** `+`, `−` and `0` also work while an item has the focus. */
      isZoomKey: (event: KeyboardEvent): boolean =>
        !event.defaultPrevented &&
        ZOOM_KEYS.has(event.key) &&
        inWorld(event.target),
      /** A surface that is only looked at pans with a hand. */
      handPointer: (): boolean => context.options().wheelZooms === true,
      inWorld,
      resize: (el: Element, width: number, height: number): void => {
        const { frame } = context.store.get();
        if (frame.width === width && frame.height === height) {
          return;
        }
        const { left, top } = el.getBoundingClientRect();
        const moved = { x: left - corner.x, y: top - corner.y };
        corner = { x: left, y: top };
        const { whole } = context.store.get();
        context.store.set({ frame: { height, width } });
        if (width === 0 || height === 0) {
          return;
        }
        if (!placed) {
          placed = true;
          follows();
          lay(startNow);
        } else if (follows()) {
          // Whole however it came to be: also dragged, or zoomed out by hand.
          if (whole && isPicture()) {
            laid = fitNow;
          }
          followFrame(frame, moved);
        } else if (isPicture()) {
          // What was whole stays whole, what was close keeps its edges.
          const now = viewport.get();
          if (whole || now.zoom <= wholeZoom()) {
            fitNow();
          } else {
            // Not through the viewport: it ignores a view that is the same,
            // but the frame around it is another.
            place(now);
          }
        }
      },
      roving,
      reveal: (rect: CanvasRect): void => {
        const { frame: all } = context.store.get();
        const frame = freeFor(rect);
        const { zoom } = viewport.get();
        const fits =
          (rect.right - rect.left) * zoom + 2 * REVEAL_PADDING <= frame.width &&
          (rect.bottom - rect.top) * zoom + 2 * REVEAL_PADDING <= frame.height;
        if (fits) {
          laid = null;
          glide(() => {
            // Not a move of the user's: those end a glide.
            viewport.reveal(
              rect,
              {
                padding: {
                  bottom:
                    all.height - frame.top - frame.height + REVEAL_PADDING,
                  left: frame.left + REVEAL_PADDING,
                  right: all.width - frame.left - frame.width + REVEAL_PADDING,
                  top: frame.top + REVEAL_PADDING,
                },
              },
              { reason: "imperative" }
            );
          });
        }
      },
      show: (rect: CanvasRect, zoom: number): void => {
        const frame = freeFor(rect);
        const { maxZoom = DEFAULT_MAX_ZOOM } = context.options();
        // Whoever is closer already stays there, if the box fits.
        const now = Math.min(
          viewport.get().zoom,
          zoomToFit(rect, frame, REVEAL_PADDING)
        );
        const near = Math.min(maxZoom, Math.max(zoom, now));
        glide(() => {
          viewport.setViewport(
            inFrame(closeView(rect, frame, near, REVEAL_PADDING), frame),
            { reason: "imperative" }
          );
        });
      },
      settle: () => {
        context.store.set({ gliding: false });
      },
      viewport,
      /**
       * A mouse wheel zooms at the pointer, as on a map. Two fingers on a
       * trackpad pan, a pinch or Ctrl / ⌘ zooms: that is the viewport's own.
       * The setting can make scrolling always zoom or always pan.
       */
      wheel: (event: WheelEvent): void => {
        stopCoast();
        const { scroll: setting = "auto", wheelZooms } = context.options();
        // A picture to look at zooms on every scroll, whatever the setting.
        const scroll = wheelZooms === true ? "zoom" : setting;
        const pinches = event.ctrlKey || event.metaKey;
        if (pinches || scroll === "pan") {
          if (pinches || !context.store.get().whole) {
            viewport.wheel(event);
          }
          return;
        }
        const source = wheelSource(event, lastWheel);
        lastWheel = { source, timeStamp: event.timeStamp };
        // Worked out before the distance is read here: Firefox only says
        // that a wheel counts in lines when its mode is asked for first.
        // A wheel that only moves sideways (tilted, or with Shift) has
        // nothing to zoom by (1) and pans like the trackpad.
        const factor = wheelZoomFactor(event);
        const at = { x: event.clientX, y: event.clientY };
        const zoomsIn = factor > 1 && (source === "mouse" || scroll === "zoom");
        if (context.store.get().whole && !zoomsIn) {
          // Nothing to move in a picture that shows whole: the page scrolls.
          return;
        }
        if (factor !== 1 && source === "mouse") {
          event.preventDefault();
          zoomBy(factor, at);
        } else if (factor !== 1 && scroll === "zoom") {
          // A stream of small steps follows the fingers, like a pinch.
          event.preventDefault();
          viewport.zoomBy(smoothZoomFactor(event), at, {
            event,
            reason: "wheel",
          });
        } else {
          viewport.wheel(event);
        }
      },
      isPicture,
      /**
       * An arrow key moves a picture that is close up. Returns whether it
       * did: one that shows whole leaves the arrows to the page.
       */
      panByKey: (event: KeyboardEvent): boolean => {
        const way = PAN_KEYS.get(event.key);
        const { frame, whole } = context.store.get();
        const withModifier =
          event.altKey || event.ctrlKey || event.metaKey || event.shiftKey;
        if (!way || !isPicture() || whole || withModifier) {
          return false;
        }
        laid = null;
        glide(() => {
          viewport.panBy(
            way.x * frame.width * KEY_PAN,
            way.y * frame.height * KEY_PAN,
            { reason: "imperative" }
          );
        });
        return true;
      },
      /** A trackpad pinch as WebKit reports it: the step since the last one. */
      pinchBy: (factor: number, at: ScreenPoint, event: Event): void => {
        stopCoast();
        viewport.zoomBy(factor, at, { event, reason: "pinch" });
      },
      zoomAt: (at: ScreenPoint): void => {
        if (!isPicture()) {
          zoomBy(ZOOM_STEP, at);
        } else if (context.store.get().whole) {
          zoomBy(PICTURE_PRESS_ZOOM, at);
        } else {
          glide(() => {
            lay(fitNow);
          });
        }
      },
      /** `+`, `−` and `0` do what the buttons do, and say so. */
      zoomByKey: (event: KeyboardEvent): boolean => {
        const run = byKey[event.key];
        const isOurs =
          !(event.defaultPrevented || isPicture()) &&
          !(event.altKey || event.ctrlKey || event.metaKey) &&
          (event.target === context.element("root") || inWorld(event.target));
        if (!run || !isOurs) {
          return false;
        }
        run();
        announce(
          context
            .options()
            .zoomMessage(Math.round(viewport.get().zoom * PERCENT))
        );
        return true;
      },
      zoomIn,
      zoomOut,
    };
  },
  live: ["viewport", "bounds", "frame", "gliding", "moving"],
  name: "canvas",
  options: {
    bounds: "value",
    controller: "value",
    covers: "action",
    fitMaxZoom: "number",
    fitPadding: "number",
    full: "boolean",
    home: "value",
    near: "value",
    itemMove: "action",
    maxZoom: "number",
    minZoom: "number",
    opening: "value",
    zoomAround: "action",
    onBackgroundPress: "callback",
    onWorldPress: "callback",
    onHold: "callback",
    onView: "callback",
    onZoomedOut: "callback",
    picture: "boolean",
    wheelZooms: "boolean",
    scroll: "value",
    startsWhole: "boolean",
    zoomMessage: "action",
  },
  slots: (slot) => ({
    item: slot<ItemProps>({
      attrs: (state, part) => ({
        tabindex: part.api.roving.tabIndex(state, part),
      }),
      bind: (el, part) => part.api.roving.bind(el, part),
      on: {
        keydown: (event, { el, api }) => {
          if (!el || event.defaultPrevented) {
            return;
          }
          if (pressesByKey(event, el)) {
            // The press of a button, for an element that only has its role.
            event.preventDefault();
            el.dispatchEvent(new MouseEvent("click", { bubbles: true }));
            return;
          }
          api.roving.keydown(event, el);
        },
      },
      props: { lead: "boolean", of: "string", value: "string" },
    }),
    minimap: slot({
      // A pointer shortcut only: the canvas keys reach every place.
      attrs: () => ({
        "aria-hidden": "true",
        style: css({ "touch-action": "none" }),
      }),
      live: live((state) => ({
        "data-idle": showsAll(state) ? "" : undefined,
      })),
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
      attrs: (state, { api }) => ({
        style: css({
          inset: "0",
          overflow: api.isPicture() ? "visible" : "scroll",
          "pointer-events": "none",
          position: "absolute",
          "scrollbar-width": "none",
          "touch-action": state.whole ? "pan-y" : "none",
        }),
      }),
      // A picture has no text to find, and a pane that scrolls would keep the
      // finger that means the page.
      bind: (el, { api }) =>
        api.isPicture() ? undefined : api.viewport.bindFindable(el),
    }),
    root: slot({
      attrs: (state, { api }) => ({
        "data-hand": api.handPointer() ? "" : undefined,
        "data-picture": api.isPicture() ? "" : undefined,
        "data-whole": state.whole ? "" : undefined,
        style: css({
          overflow: "clip",
          "touch-action": state.whole ? "pan-y" : "none",
          "user-select": "none",
        }),
        // With items the tab stop is one of them; the zoom keys work there.
        tabindex: state.hasItems ? "-1" : "0",
      }),
      bind: (el, { api }) => {
        const observer = new ResizeObserver(([entry]) => {
          if (entry) {
            api.resize(el, entry.contentRect.width, entry.contentRect.height);
          }
        });
        observer.observe(el);
        // The first size at once, not a frame later: a view that is fitted
        // with its page can be the place a page closes into (ADR 009).
        api.resize(el, el.clientWidth, el.clientHeight);

        // A press on empty space pans at once. A press on an item pans once
        // it has moved far enough to be a drag; the viewport only starts
        // from a press (and needs every finger for a pinch), so it gets one
        // made from that move, and the click the drag ends in is dropped.
        const waiting = new Map<number, PointerEvent>();
        let pressAt: ScreenPoint | null = null;
        let dragged = false;
        // A finger that rests on an item. Where that did something (a
        // preview opened), no drag starts from it any more and, like after
        // a drag, the click of its release is dropped. On anything else
        // (a union, a handle, an empty place) it stays an ordinary press.
        let holding: ReturnType<typeof setTimeout> | undefined;
        const endHold = (): void => {
          clearTimeout(holding);
        };
        const startHold = (event: PointerEvent): void => {
          const { target, pointerId } = event;
          if (
            event.pointerType !== "touch" ||
            !event.isPrimary ||
            !(target instanceof Element)
          ) {
            return;
          }
          holding = setTimeout(() => {
            if (api.heldOn(target)) {
              waiting.delete(pointerId);
              dragged = true;
            }
          }, HOLD_TIME);
        };
        /** Hands a waiting finger to the viewport, from where it is. */
        const handOver = (
          { isPrimary, pointerId, pointerType }: PointerEvent,
          at: ScreenPoint
        ): void => {
          waiting.delete(pointerId);
          endHold();
          dragged = true;
          api.viewport.pointerdown(
            new PointerEvent("pointerdown", {
              button: 0,
              buttons: 1,
              clientX: at.x,
              clientY: at.y,
              isPrimary,
              pointerId,
              pointerType,
            })
          );
        };
        const down = (event: PointerEvent): void => {
          api.grab();
          endHold();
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
            waiting.set(event.pointerId, event);
            startHold(event);
            // A second finger on a picture is a pinch, also while one of the
            // two rests: neither waits to move.
            if (api.isPicture() && !event.isPrimary) {
              for (const finger of waiting.values()) {
                handOver(finger, { x: finger.clientX, y: finger.clientY });
              }
            }
          }
        };
        const move = (event: PointerEvent): void => {
          const from = waiting.get(event.pointerId);
          if (from && isDrag({ x: from.clientX, y: from.clientY }, event)) {
            handOver(event, { x: event.clientX, y: event.clientY });
          }
        };
        const release = (event: PointerEvent): void => {
          waiting.delete(event.pointerId);
          endHold();
          if (event.type === "pointerup" && event.isPrimary) {
            api.letGo();
          }
        };
        const click = (event: MouseEvent): void => {
          // The click a drag or a hold ends in is dropped. After a finger
          // it comes some time after the release, so `dragged` stays until
          // then or until the next press. A click from the keyboard
          // (`detail` 0) is never that one.
          const ends = dragged && event.detail > 0;
          dragged = false;
          if (ends) {
            event.stopPropagation();
            event.preventDefault();
            return;
          }
          api.worldPress(event);
          if (event.target === el && pressAt && !isDrag(pressAt, event)) {
            api.backgroundPress();
          }
        };
        // Two fingers always zoom, also where one of them scrolls the page.
        const touch = (event: TouchEvent): void => {
          if (api.isPicture() && event.touches.length > 1) {
            event.preventDefault();
          }
        };
        const unbindPinch = bindTrackpadPinch(el, api.pinchBy);
        el.addEventListener("touchstart", touch, { passive: false });
        el.addEventListener("pointerdown", down);
        el.addEventListener("pointermove", move);
        el.addEventListener("pointerup", release);
        el.addEventListener("pointercancel", release);
        el.addEventListener("click", click, true);
        // Where a long press brings up a context menu, that is what it does.
        el.addEventListener("contextmenu", endHold, true);
        return () => {
          observer.disconnect();
          el.removeEventListener("touchstart", touch);
          unbindPinch();
          el.removeEventListener("pointerdown", down);
          el.removeEventListener("pointermove", move);
          el.removeEventListener("pointerup", release);
          el.removeEventListener("pointercancel", release);
          el.removeEventListener("click", click, true);
          el.removeEventListener("contextmenu", endHold, true);
          endHold();
        };
      },
      on: {
        dblclick: (event, { el, api }) => {
          const onPicture = api.isPicture() && api.inWorld(event.target);
          if (event.target === el || onPicture) {
            api.zoomAt({ x: event.clientX, y: event.clientY });
          }
        },
        keydown: (event, { el, api }) => {
          if (event.target === el && event.key === "Home") {
            event.preventDefault();
            api.home();
          } else if (event.target === el && api.panByKey(event)) {
            event.preventDefault();
          } else if (api.zoomByKey(event)) {
            event.preventDefault();
          } else if (event.target === el || api.isZoomKey(event)) {
            api.viewport.keydown(event);
          }
        },
        wheel: (event, { api }) => {
          api.wheel(event);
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
        "data-moving": state.moving ? "" : undefined,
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
    bounds: options.bounds,
    focused: null,
    frame: { height: 0, width: 0 },
    gliding: false,
    hasItems: false,
    moving: false,
    whole: options.picture === true,
    viewport: { x: 0, y: 0, zoom: 1 },
  }),
  sync: ({ bounds }) => ({ bounds }),
});
