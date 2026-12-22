import { KnownProblemError } from "@urahn/core";

import type { PosterDrawing } from "../export";
import type { Drawer } from "./client";
import type { View } from "./paint";
import type { SheetData } from "./protocol";
import type { PickArea } from "./scene";

/*
 * A drawn poster on the page: two pictures the worker paints. One of the
 * whole sheet, coarse, so there is always something to see; over it one
 * of the part in view with some room around it, pixel for pixel as the
 * screen shows it (a picture the browser has to shrink or enlarge loses
 * its letters). Moving within that room only moves the pictures; a view
 * that leaves it or is zoomed gets a new one, once the zoom rests: first
 * the part in view (rough after a large zoom), then the room around it.
 * The page itself draws nothing.
 */

/** The whole sheet is kept at about this many pixels. */
const WHOLE_PIXELS = 1_500_000;
/**
 * With room around the view the picture has at most this many pixels (a
 * phone's browser gives a canvas no more than about 16 million).
 */
const ROOMY_PIXELS = 16_000_000;
/** The view alone is painted sharp up to this many: a 6K screen in full. */
const MOST_PIXELS = 36_000_000;
/** Sizes closer than this share are the same size. */
const SAME_SIZE = 0.001;
/**
 * Painted beyond the view on every side, as a share of it: room to move,
 * as much as the pixels allow.
 */
const MARGINS = [0.25, 0.1] as const;

/** The worker's SVG text as a drawing that can be written out. */
const svgOf = (markup: string): SVGSVGElement => {
  const root = new DOMParser().parseFromString(
    markup,
    "image/svg+xml"
  ).documentElement;
  if (!(root instanceof SVGSVGElement)) {
    throw new TypeError("The poster's drawing could not be read.");
  }
  return root;
};

export interface Stage {
  /**
   * Shows `sheet` once the worker has it; the sheet before stays until
   * then. Gives what can be pressed on it, or `null` when a newer sheet
   * took its place meanwhile.
   */
  show: (sheet: SheetData) => Promise<readonly PickArea[] | null>;
  /**
   * The sheet shown now, for a file. It stays this sheet: once another is
   * shown or the stage is closed, its pictures fail, so no file is put
   * together from two posters.
   */
  drawing: () => PosterDrawing;
  close: () => void;
}

interface Shown {
  id: number;
  width: number;
  height: number;
}

interface Part {
  left: number;
  top: number;
  right: number;
  bottom: number;
}

interface Wanted {
  view: View;
  width: number;
  height: number;
  /** The screen's pixels for one of the page, when this was worked out. */
  ratio: number;
  /** What of the sheet is in view, without the room around it. */
  seen: Part;
  /** With the room around the view that this view gets: the last step. */
  roomy: boolean;
}

const put = (canvas: HTMLCanvasElement, picture: ImageBitmap): void => {
  canvas.width = picture.width;
  canvas.height = picture.height;
  canvas.getContext("bitmaprenderer")?.transferFromImageBitmap(picture);
};

const between = (value: number, low: number, high: number): number =>
  Math.min(high, Math.max(low, value));

/**
 * The pictures a view is painted in, one after the other, each sharper or
 * larger than the one before: the part in view at half the sharpness (a
 * quarter of the pixels, there soon after a zoom), the part in view, and
 * with room around it to move.
 */
interface Steps {
  rough: Wanted;
  inView: Wanted;
  last: Wanted;
}

/** How sharp the first picture after a zoom is, against the screen. */
const QUICK_SHARPNESS = 0.5;

/**
 * The part of the sheet to paint for what `frame` shows of `host`, at the
 * screen's sharpness; `null` when the sheet is out of view. Sharpness comes
 * before room to move: on a large screen the room around the view is given
 * up first, and only a view larger than any screen is painted coarser.
 */
const wantedIn = (
  host: Element,
  frame: Element,
  shown: Shown
): Steps | null => {
  const sheet = host.getBoundingClientRect();
  const seen = frame.getBoundingClientRect();
  if (sheet.width <= 0 || seen.width <= 0) {
    return null;
  }
  const ratio = globalThis.devicePixelRatio || 1;
  /** Screen pixels for one millimetre of the sheet. */
  const zoom = sheet.width / shown.width;
  const sharp = zoom * ratio;
  // The picture starts on a pixel of the screen, so it is not blurred.
  const snap = (edge: number, rough: number): number =>
    (Math.floor((edge + rough * zoom) * ratio) / ratio - edge) / zoom;
  const partWith = (margin: number): Part => {
    const roomX = (seen.width * margin) / zoom;
    const roomY = (seen.height * margin) / zoom;
    const roughLeft = between(
      (seen.left - sheet.left) / zoom - roomX,
      0,
      shown.width
    );
    const roughTop = between(
      (seen.top - sheet.top) / zoom - roomY,
      0,
      shown.height
    );
    return {
      bottom: between(
        (seen.bottom - sheet.top) / zoom + roomY,
        0,
        shown.height
      ),
      left: Math.max(0, snap(sheet.left, roughLeft)),
      right: between((seen.right - sheet.left) / zoom + roomX, 0, shown.width),
      top: Math.max(0, snap(sheet.top, roughTop)),
    };
  };
  const pixelsOf = (part: Part): number =>
    (part.right - part.left) * (part.bottom - part.top) * sharp * sharp;
  const bare = partWith(0);
  const roomy =
    MARGINS.map(partWith).find((tried) => pixelsOf(tried) <= ROOMY_PIXELS) ??
    bare;
  const wanted = (part: Part, scale: number, last: boolean): Wanted | null => {
    const { left, top, right, bottom } = part;
    if (right <= left || bottom <= top) {
      return null;
    }
    return {
      height: Math.max(1, Math.ceil((bottom - top) * scale)),
      ratio,
      roomy: last,
      seen: bare,
      view: { left, scale, top },
      width: Math.max(1, Math.ceil((right - left) * scale)),
    };
  };
  const scaleOf = (part: Part): number => {
    const pixels = pixelsOf(part);
    return pixels > MOST_PIXELS
      ? sharp * Math.sqrt(MOST_PIXELS / pixels)
      : sharp;
  };
  const last = wanted(roomy, scaleOf(roomy), true);
  const sharpBare = scaleOf(bare);
  // Where the sheet ends at the view, the room around it may add nothing.
  const sameAsBare =
    roomy.left === bare.left &&
    roomy.top === bare.top &&
    roomy.right === bare.right &&
    roomy.bottom === bare.bottom;
  const inView = wanted(bare, sharpBare, sameAsBare);
  const rough = wanted(bare, sharpBare * QUICK_SHARPNESS, false);
  return last && inView && rough ? { inView, last, rough } : null;
};

/**
 * Whether the picture `painted` still shows all that `wanted` has in view,
 * at least as sharp: moving within the room around the view needs no new
 * picture. The last step is only done by a picture that had its room.
 */
const covers = (painted: Wanted | null, wanted: Wanted): boolean =>
  painted !== null &&
  (painted.roomy || !wanted.roomy) &&
  painted.view.scale >= wanted.view.scale * (1 - SAME_SIZE) &&
  painted.view.left <= wanted.seen.left &&
  painted.view.top <= wanted.seen.top &&
  painted.view.left + painted.width / painted.view.scale >= wanted.seen.right &&
  painted.view.top + painted.height / painted.view.scale >= wanted.seen.bottom;

/**
 * After a zoom the picture waits this long for the hand to rest: one
 * painted for every step of a zoom would hold back the one it ends at.
 */
const REST_MS = 80;

const LAID_OVER = {
  left: "0",
  pointerEvents: "none",
  position: "absolute",
  top: "0",
  transformOrigin: "0 0",
} as const;

export const createStage = (
  host: HTMLElement,
  whole: HTMLCanvasElement,
  over: HTMLElement,
  drawer: Drawer,
  /** A picture could not be painted: the page has to draw the poster. */
  onFail: (error: unknown) => void
): Stage => {
  const frame = host.closest('[data-slot="canvas"]') ?? document.body;
  const world = host.closest<HTMLElement>('[data-slot="canvas-world"]');
  /*
   * The sharp picture does not lie in the world that is moved and zoomed
   * but over it, at rest pixel for pixel on the screen with no transform
   * above it: Safari draws what lies in a zoomed layer at the layer's own
   * small size and enlarges that, which made a poster zoomed in coarse.
   * `over` follows the sheet the same way, for what is drawn over it.
   */
  const near = document.createElement("canvas");
  near.setAttribute("aria-hidden", "true");
  near.hidden = true;
  Object.assign(near.style, LAID_OVER);
  Object.assign(over.style, LAID_OVER);
  if (world) {
    world.after(near, over);
  } else {
    host.append(near, over);
  }
  const layer = near.parentElement ?? host;
  let shown: Shown | null = null;
  let painted: Wanted | null = null;
  let asked = 0;
  let again = false;
  let closed = false;
  let scheduled = 0;
  /** Settles when the worker has the sheet last handed to it. */
  let taken: Promise<void> = Promise.resolve();

  /**
   * Puts the picture and `over` where the sheet is on the screen now, and
   * tells the zoom it is shown at (`null` while there is no sheet).
   */
  const place = (): number | null => {
    if (!shown) {
      return null;
    }
    const sheet = host.getBoundingClientRect();
    const base = layer.getBoundingClientRect();
    const zoom = sheet.width / shown.width;
    const left = sheet.left - base.left + layer.scrollLeft;
    const top = sheet.top - base.top + layer.scrollTop;
    over.style.transform = `translate(${left}px, ${top}px) scale(${zoom})`;
    // As the canvas tells its world: a line over the sheet keeps its width.
    over.style.setProperty("--canvas-zoom", String(zoom));
    if (!painted) {
      return zoom;
    }
    const x = left + painted.view.left * zoom;
    const y = top + painted.view.top * zoom;
    /** How much larger the picture is shown than it was painted for. */
    const grown = (painted.ratio * zoom) / painted.view.scale;
    const atRest = Math.abs(grown - 1) < SAME_SIZE;
    // At its own size the picture lies on the screen's pixels, and is shown
    // pixel for pixel: a fraction of a pixel off, the browser would smooth
    // it and its letters blur.
    const { ratio } = painted;
    const onPixel = (value: number): number =>
      Math.round(value * ratio) / ratio;
    near.style.transform = atRest
      ? `translate(${onPixel(x)}px, ${onPixel(y)}px)`
      : `translate(${x}px, ${y}px) scale(${grown})`;
    near.style.imageRendering = atRest ? "pixelated" : "";
    return zoom;
  };

  /** When the zoom last changed, and what it was. */
  let zoomed = { at: 0, zoom: 0 };
  let resting = 0;

  const paintNear = async (): Promise<void> => {
    const sheet = closed ? null : shown;
    const steps = sheet ? wantedIn(host, frame, sheet) : null;
    if (!(sheet && steps) || covers(painted, steps.last)) {
      return;
    }
    // A zoom still going on gets no picture yet; a new sheet does at once.
    const waited = performance.now() - zoomed.at;
    if (painted && waited < REST_MS) {
      clearTimeout(resting);
      resting = window.setTimeout(schedule, REST_MS - waited);
      return;
    }
    // A new sheet starts sharp: the one before stands until then.
    const first = painted ? [steps.rough, steps.inView] : [steps.inView];
    const wanted = first.find((step) => !covers(painted, step)) ?? steps.last;
    const picture = await drawer.paint(sheet.id, wanted.view, wanted);
    if (!picture) {
      return;
    }
    if (closed || shown !== sheet) {
      picture.close();
      return;
    }
    put(near, picture);
    near.style.width = `${wanted.width / wanted.ratio}px`;
    near.style.height = `${wanted.height / wanted.ratio}px`;
    near.hidden = false;
    painted = wanted;
    place();
    // The next, sharper or larger step follows.
    again = true;
  };

  /** The pictures being painted; settles once the view as it is now has its own. */
  let running: Promise<void> | null = null;

  /** One picture at a time; a view that moved meanwhile gets the next. */
  const refresh = async (): Promise<void> => {
    again = true;
    running ??= (async () => {
      try {
        while (again) {
          again = false;
          // oxlint-disable-next-line no-await-in-loop -- each picture is for the view as it is then
          await paintNear();
        }
      } catch (error) {
        // Without sharp pictures the poster would stay coarse for good.
        if (!closed) {
          onFail(error);
        }
      } finally {
        running = null;
      }
    })();
    await running;
  };

  const schedule = (): void => {
    const zoom = place();
    if (zoom !== null && Math.abs(zoom - zoomed.zoom) > zoom * SAME_SIZE) {
      zoomed = { at: performance.now(), zoom };
    }
    if (scheduled === 0) {
      scheduled = requestAnimationFrame(() => {
        scheduled = 0;
        void refresh();
        // A move made from code glides: the pictures follow it frame by frame.
        if (world?.dataset.gliding !== undefined) {
          schedule();
        }
      });
    }
  };

  const moved = new MutationObserver(schedule);
  if (world) {
    moved.observe(world, {
      attributeFilter: ["style", "data-gliding", "data-moving"],
      attributes: true,
    });
    world.addEventListener("transitionend", schedule);
  }
  const resized = new ResizeObserver(schedule);
  resized.observe(frame);

  /** The whole sheet, coarse, under the sharp picture. */
  const paintWhole = async (
    id: number,
    sheet: { width: number; height: number },
    mine: number
  ): Promise<void> => {
    const scale = Math.sqrt(WHOLE_PIXELS / (sheet.width * sheet.height));
    try {
      const picture = await drawer.paint(
        id,
        { left: 0, scale, top: 0 },
        {
          height: Math.max(1, Math.round(sheet.height * scale)),
          width: Math.max(1, Math.round(sheet.width * scale)),
        }
      );
      if (closed || mine !== asked || !picture) {
        picture?.close();
        return;
      }
      put(whole, picture);
    } catch (error) {
      if (!closed) {
        onFail(error);
      }
    }
  };

  return {
    close: () => {
      closed = true;
      moved.disconnect();
      resized.disconnect();
      world?.removeEventListener("transitionend", schedule);
      cancelAnimationFrame(scheduled);
      clearTimeout(resting);
      near.remove();
      over.remove();
    },
    drawing: () => {
      const meant = (async () => {
        // A sheet on its way is the one meant: the worker holds it already.
        await taken;
        return shown;
      })();
      const read = async <T>(
        ask: (id: number) => Promise<T | null>
      ): Promise<T> => {
        const sheet = await meant;
        let answer: T | null = null;
        try {
          answer = sheet && !closed ? await ask(sheet.id) : null;
        } catch (error) {
          // A worker let go of with the page has not failed.
          if (!closed) {
            throw error;
          }
        }
        if (answer === null) {
          throw new KnownProblemError("poster-changed");
        }
        return answer;
      };
      return {
        paint: async ({ left, top, width: across }, width, height) =>
          await read(
            async (id) =>
              await drawer.paint(
                id,
                { left, scale: width / across, top },
                { height, width }
              )
          ),
        svg: async () =>
          svgOf(await read(async (id) => await drawer.markup(id))),
      };
    },
    show: async (sheet) => {
      asked += 1;
      const mine = asked;
      const taking = drawer.take(sheet);
      taken = (async () => {
        try {
          await taking;
        } catch {
          // Said to whoever asked for the sheet.
        }
      })();
      const { sheet: id, picks } = await taking;
      if (closed || mine !== asked) {
        return null;
      }
      // First what is looked at: with it the sheet is shown. The whole
      // sheet under it, for where the view moves next, follows.
      shown = { height: sheet.height, id, width: sheet.width };
      painted = null;
      over.style.width = `${sheet.width}px`;
      over.style.height = `${sheet.height}px`;
      // The part in view; the room around it follows, and the whole sheet.
      await paintNear();
      if (closed || mine !== asked) {
        return null;
      }
      void (async () => {
        await refresh();
        await paintWhole(id, sheet, mine);
      })();
      return picks;
    },
  };
};
