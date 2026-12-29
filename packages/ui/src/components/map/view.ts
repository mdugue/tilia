import { motionTokens } from "../../lib/css-token";
import { glide } from "../../lib/glide";
import { prefersReducedMotion } from "../canvas/canvas";
import { ZOOM_STEP } from "../canvas/zoom-step";
import { cameraBetween, frameOn, project, toWorld, zoomedAt } from "./camera";
import type { Camera, GeoPoint, ScreenPoint, Size } from "./camera";

/*
 * One map picture: where its camera stands and what stands on it. Pins are
 * elements that are moved here, not by React, and lines are drawn on one
 * canvas, so a pan or a journey of thirty seconds draws nothing anew.
 */

/** The colours of the lines, as the page has them now. */
export interface Inks {
  /** The way of a life. */
  line: string;
  /** The second life beside it. */
  second: string;
  /** What steps back. */
  quiet: string;
  /** The ground, for the rim around a line. */
  paper: string;
}

export type DrawMap = (
  context: CanvasRenderingContext2D,
  at: (point: GeoPoint) => ScreenPoint,
  inks: Inks
) => void;

/** The map under the picture: moves along with it. */
interface Ground {
  /** Puts the ground's camera there and returns where it stopped. */
  jump: (camera: Camera) => Camera;
}

interface GlideOptions {
  /** How long the way takes, in ms; a little longer than a page's glide. */
  duration?: number;
}

interface ShowOptions extends GlideOptions {
  maxZoom?: number;
}

/** Ways across a map are long: twice the glide of a page. */
export const flightMs = (): number => motionTokens().glide * 2;
/** A map counts in doublings. */
const STEP = Math.log2(ZOOM_STEP);
/** Room around what is shown whole: pins and their names reach out. */
const DEFAULT_PADDING = 64;

export interface MapView {
  camera: () => Camera;
  size: () => Size;
  /** False until the picture has a size and a camera. */
  isReady: () => boolean;
  /** After every move of the camera and every `refresh`. */
  subscribe: (listener: () => void) => () => void;
  /** Says how large the picture is; the first time it lays the camera. */
  resize: (size: Size) => void;
  /**
   * What "show all" shows, and the part of it the map opens with. Glides
   * there when it is another set of points.
   */
  frame: (points: readonly GeoPoint[], start?: readonly GeoPoint[]) => void;
  /** The point "home" leads to. */
  setHome: (point: GeoPoint | null) => void;
  show: (points: readonly GeoPoint[], options?: ShowOptions) => void;
  fit: () => void;
  home: () => void;
  zoomIn: () => void;
  zoomOut: () => void;
  /** Keeps an element at a point; one that `moves` goes with the clock too. */
  place: (
    element: HTMLElement,
    point: () => GeoPoint,
    moves?: boolean
  ) => () => void;
  /** Draws lines, in the order they were added. */
  draw: (paint: DrawMap) => () => void;
  setCanvas: (canvas: HTMLCanvasElement | null, inks: () => Inks) => void;
  /** Moves the pins and draws the lines again where the camera stands. */
  refresh: () => void;
  /** Another moment under the same camera: only what moves by itself. */
  tick: () => void;
  setGround: (ground: Ground | null) => void;
  /** The ground was moved by hand. */
  follow: (camera: Camera, byHand: boolean) => void;
  /** Whether a hand has moved the view since it was last framed. */
  isHeld: () => boolean;
}

const keyOf = (points: readonly GeoPoint[]): string =>
  points.map(({ lat, lng }) => `${lat},${lng}`).join(";");

/** A phone spends no more than this part of its width on each edge. */
const EDGE = 1 / 4;

export const createMapView = (padding = DEFAULT_PADDING): MapView => {
  let camera: Camera = frameOn([], { height: 1, width: 1 }, { padding: 0 });
  let size: Size = { height: 0, width: 0 };
  let ready = false;
  let held = false;
  let framed: readonly GeoPoint[] = [];
  let opening: readonly GeoPoint[] = [];
  /** What the view was last put on; another size shows the same. */
  let shown: { points: readonly GeoPoint[]; maxZoom?: number } | null = null;
  let homePoint: GeoPoint | null = null;
  let ground: Ground | null = null;
  let canvas: HTMLCanvasElement | null = null;
  let inksNow: (() => Inks) | null = null;
  /** Breaks off the way the camera is on. */
  let end: (() => void) | null = null;
  const pins = new Map<
    HTMLElement,
    { moves: boolean; point: () => GeoPoint }
  >();
  const paints = new Set<DrawMap>();
  const listeners = new Set<() => void>();

  const at = (point: GeoPoint): ScreenPoint => project(camera, size, point);

  const put = (element: HTMLElement, point: () => GeoPoint): void => {
    const { x, y } = at(point());
    element.style.transform = `translate(${x}px, ${y}px)`;
  };

  const paint = (): void => {
    const context = canvas?.getContext("2d");
    if (!(canvas && context && inksNow)) {
      return;
    }
    const ratio = globalThis.devicePixelRatio || 1;
    const width = Math.round(size.width * ratio);
    const height = Math.round(size.height * ratio);
    if (canvas.width !== width || canvas.height !== height) {
      canvas.width = width;
      canvas.height = height;
    }
    context.setTransform(ratio, 0, 0, ratio, 0, 0);
    context.clearRect(0, 0, size.width, size.height);
    const inks = inksNow();
    for (const draw of paints) {
      context.save();
      draw(context, at, inks);
      context.restore();
    }
  };

  const refresh = (): void => {
    if (!ready) {
      return;
    }
    for (const [element, { point }] of pins) {
      put(element, point);
    }
    paint();
    for (const listener of listeners) {
      listener();
    }
  };

  const tick = (): void => {
    if (!ready) {
      return;
    }
    for (const [element, { moves, point }] of pins) {
      if (moves) {
        put(element, point);
      }
    }
    paint();
  };

  const stop = (): void => {
    end?.();
    end = null;
  };

  const room = (): number => Math.min(padding, size.width * EDGE);

  const setCamera = (next: Camera): void => {
    camera = ground?.jump(next) ?? next;
    refresh();
  };

  const glideTo = (to: Camera, options: GlideOptions = {}): void => {
    stop();
    const from = camera;
    if (!ready || prefersReducedMotion()) {
      setCamera(to);
      return;
    }
    end = glide(
      (progress) => {
        setCamera(cameraBetween(from, to, progress));
      },
      () => {
        end = null;
        setCamera(to);
      },
      options.duration ?? flightMs()
    );
  };

  const show = (
    points: readonly GeoPoint[],
    { maxZoom, ...options }: ShowOptions = {}
  ): void => {
    shown = { maxZoom, points };
    glideTo(frameOn(points, size, { maxZoom, padding: room() }), options);
  };

  const fit = (): void => {
    held = false;
    show(framed);
  };

  const zoomBy = (steps: number): void => {
    held = true;
    glideTo(zoomedAt(camera, size, steps), {
      duration: motionTokens().glide,
    });
  };

  return {
    camera: () => camera,
    draw: (added) => {
      paints.add(added);
      if (ready) {
        paint();
      }
      return () => {
        paints.delete(added);
        if (ready) {
          paint();
        }
      };
    },
    fit,
    follow: (next, byHand) => {
      if (byHand) {
        stop();
        held = true;
      }
      camera = next;
      refresh();
    },
    frame: (points, start = points) => {
      const same = keyOf(start) === keyOf(opening);
      framed = points;
      opening = start;
      if (!same && ready) {
        held = false;
        show(opening);
      }
    },
    home: () => {
      if (homePoint) {
        held = true;
        const zoom = Math.max(camera.zoom, 6);
        glideTo({ ...toWorld(homePoint), zoom });
      }
    },
    isHeld: () => held,
    isReady: () => ready,
    place: (element, point, moves = false) => {
      pins.set(element, { moves, point });
      if (ready) {
        put(element, point);
      }
      return () => {
        pins.delete(element);
      };
    },
    refresh,
    resize: (next) => {
      if (next.width === 0 || next.height === 0) {
        return;
      }
      const first = !ready;
      size = next;
      ready = true;
      if (first || !(held || end)) {
        const { maxZoom, points } = shown ?? { points: opening };
        setCamera(frameOn(points, size, { maxZoom, padding: room() }));
      } else {
        refresh();
      }
    },
    setCanvas: (next, inks) => {
      canvas = next;
      inksNow = inks;
    },
    setGround: (next) => {
      ground = next;
      if (next && ready) {
        setCamera(camera);
      }
    },
    setHome: (point) => {
      homePoint = point;
    },
    show,
    size: () => size,
    subscribe: (listener) => {
      listeners.add(listener);
      return () => {
        listeners.delete(listener);
      };
    },
    tick,
    zoomIn: () => {
      zoomBy(STEP);
    },
    zoomOut: () => {
      zoomBy(-STEP);
    },
  };
};
