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
 * that leaves it or is zoomed gets a new one. The page itself draws nothing.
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

export interface Stage {
  /**
   * Shows `sheet` once the worker has it; the sheet before stays until
   * then. Gives what can be pressed on it, or `null` when a newer sheet
   * took its place meanwhile.
   */
  show: (sheet: SheetData) => Promise<readonly PickArea[] | null>;
  /** The sheet shown as SVG text, for a file. */
  markup: () => Promise<string | null>;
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
}

const put = (canvas: HTMLCanvasElement, picture: ImageBitmap): void => {
  canvas.width = picture.width;
  canvas.height = picture.height;
  canvas.getContext("bitmaprenderer")?.transferFromImageBitmap(picture);
};

const between = (value: number, low: number, high: number): number =>
  Math.min(high, Math.max(low, value));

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
): Wanted | null => {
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
  const part =
    MARGINS.map(partWith).find((tried) => pixelsOf(tried) <= ROOMY_PIXELS) ??
    bare;
  const { left, top, right, bottom } = part;
  if (right <= left || bottom <= top) {
    return null;
  }
  const pixels = pixelsOf(part);
  const scale =
    pixels > MOST_PIXELS ? sharp * Math.sqrt(MOST_PIXELS / pixels) : sharp;
  return {
    height: Math.max(1, Math.ceil((bottom - top) * scale)),
    ratio,
    seen: bare,
    view: { left, scale, top },
    width: Math.max(1, Math.ceil((right - left) * scale)),
  };
};

/**
 * Whether the picture `painted` still shows all that `wanted` has in view,
 * as sharp: moving within the room around the view needs no new picture.
 */
const covers = (painted: Wanted | null, wanted: Wanted): boolean =>
  painted !== null &&
  painted.view.scale === wanted.view.scale &&
  painted.view.left <= wanted.seen.left &&
  painted.view.top <= wanted.seen.top &&
  painted.view.left + painted.width / painted.view.scale >= wanted.seen.right &&
  painted.view.top + painted.height / painted.view.scale >= wanted.seen.bottom;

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

  /** Puts the picture and `over` where the sheet is on the screen now. */
  const place = (): void => {
    if (!shown) {
      return;
    }
    const sheet = host.getBoundingClientRect();
    const base = layer.getBoundingClientRect();
    const zoom = sheet.width / shown.width;
    const left = sheet.left - base.left + layer.scrollLeft;
    const top = sheet.top - base.top + layer.scrollTop;
    over.style.transform = `translate(${left}px, ${top}px) scale(${zoom})`;
    if (!painted) {
      return;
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
  };

  const paintNear = async (): Promise<void> => {
    const sheet = closed ? null : shown;
    const wanted = sheet ? wantedIn(host, frame, sheet) : null;
    if (!(sheet && wanted) || covers(painted, wanted)) {
      return;
    }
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
    place();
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
      near.remove();
      over.remove();
    },
    markup: async () => {
      // A sheet on its way is the one meant: the worker holds it already.
      await taken;
      return shown ? await drawer.markup(shown.id) : null;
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
      await refresh();
      if (closed || mine !== asked) {
        return null;
      }
      void paintWhole(id, sheet, mine);
      return picks;
    },
  };
};
