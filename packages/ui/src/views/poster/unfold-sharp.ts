import { useEffect, useEffectEvent, useMemo, useRef, useState } from "react";
import type { RefObject } from "react";

import { run } from "../../lib/run";
import { drawingOfSvg } from "./export";
import type { PosterDrawing } from "./export";
import { panelSize } from "./paper";
import type { Panels } from "./paper";
import { seenOf } from "./unfold";
import type { SidePart, UnfoldScene } from "./unfold";

/*
 * What a zoom brings close of the folded plan, painted once more at the size
 * it is seen at: the pictures of its two whole sides would be coarse there.
 */

/** From how far away the plan is seen, in pixels. */
export const DISTANCE = 2600;
/** This long after the last move the panels are drawn at the size they rest in. */
export const REST_MS = 120;
/** The part in view is painted at this many pixels at most, for each side. */
const SHARP_PIXELS = 12_000_000;
/** Painted beyond the view, as a share of it: room to move before the next. */
const SHARP_MARGIN = 0.15;
/** Up to this much larger than it is drawn, a panel still looks sharp. */
const LITTLE_LARGER = 1.2;
/** A sharp part this much too coarse, or too fine, is painted anew. */
const COARSE = 1.05;
const FINE = 1.4;
export interface Sheet {
  width: number;
  height: number;
}

export interface Room {
  width: number;
  height: number;
  /** The screen's pixels for one of the page. */
  ratio: number;
}

/** The part of a side in view, painted for the size it is seen at. */
export interface Sharp extends SidePart {
  content: unknown;
  picture: ImageBitmap;
  /** The screen's pixels for a millimetre it was painted with. */
  perMm: number;
}

/** What the frame shows of the stage, in the stage's own pixels, and its zoom. */
export interface View extends SidePart {
  zoom: number;
}

/**
 * What is in view, each time the canvas has come to rest; `null` before.
 * Read from the page, where a glide or a gesture has really arrived.
 */
export const useView = (
  stageRef: RefObject<HTMLElement | null>
): View | null => {
  const [view, setView] = useState<View | null>(null);
  useEffect(() => {
    const stage = stageRef.current;
    const frame = stage?.closest('[data-slot="canvas"]');
    const world = stage?.closest<HTMLElement>('[data-slot="canvas-world"]');
    let timer = 0;
    const read = () => {
      if (!(stage && frame && world)) {
        return;
      }
      if (world.dataset.gliding !== undefined) {
        later();
        return;
      }
      const shown = stage.getBoundingClientRect();
      const seen = frame.getBoundingClientRect();
      const zoom = shown.width / Math.max(1, stage.offsetWidth);
      setView({
        bottom: (seen.bottom - shown.top) / zoom,
        left: (seen.left - shown.left) / zoom,
        right: (seen.right - shown.left) / zoom,
        top: (seen.top - shown.top) / zoom,
        zoom,
      });
    };
    const later = () => {
      clearTimeout(timer);
      timer = window.setTimeout(read, REST_MS);
    };
    later();
    const moved = new MutationObserver(later);
    const resized = new ResizeObserver(later);
    if (stage && world) {
      moved.observe(world, { attributeFilter: ["style", "data-gliding"] });
      resized.observe(stage);
    }
    return () => {
      clearTimeout(timer);
      moved.disconnect();
      resized.disconnect();
    };
  }, [stageRef]);
  return view;
};

type SeenPart = SidePart & { perMm: number };

/** `seen` with room around it to move, within the sheet. */
const partAround = (
  seen: SidePart,
  sheet: { width: number; height: number },
  margin: number
): SidePart => {
  const roomX = (seen.right - seen.left) * margin;
  const roomY = (seen.bottom - seen.top) * margin;
  return {
    bottom: Math.min(sheet.height, seen.bottom + roomY),
    left: Math.max(0, seen.left - roomX),
    right: Math.min(sheet.width, seen.right + roomX),
    top: Math.max(0, seen.top - roomY),
  };
};

/**
 * What to paint of a side for the part in view: with room around it, as
 * sharp as the pixels allow; `null` where the panels as they are drawn, at
 * `perMm`, are as good.
 */
const sharperOf = (
  seen: SeenPart | null,
  sheet: { width: number; height: number },
  perMm: number
): SeenPart | null => {
  if (!seen) {
    return null;
  }
  const part = partAround(seen, sheet, SHARP_MARGIN);
  const area = (part.right - part.left) * (part.bottom - part.top);
  const fine = Math.min(
    seen.perMm,
    Math.sqrt(SHARP_PIXELS / Math.max(1, area))
  );
  return fine > perMm * LITTLE_LARGER ? { ...part, perMm: fine } : null;
};

/** Whether `sharp` still shows all of `inView`, neither coarser nor far finer than `perMm`. */
const serves = (sharp: Sharp, inView: SidePart, perMm: number): boolean =>
  sharp.left <= inView.left &&
  sharp.top <= inView.top &&
  sharp.right >= inView.right &&
  sharp.bottom >= inView.bottom &&
  sharp.perMm * COARSE >= perMm &&
  sharp.perMm <= perMm * FINE;

/**
 * The part of a side in view, painted at the size it is seen at once
 * everything rests; `null` where the panels as they are drawn, at `perMm`
 * pixels of the screen for a millimetre, will do.
 */
export const useSharp = (
  drawn: () => SVGSVGElement | null | undefined,
  sheet: { width: number; height: number },
  content: unknown,
  seen: SeenPart | null,
  perMm: number,
  queueRef: RefObject<Promise<void>>
): Sharp | null => {
  const [painted, setPainted] = useState<Sharp | null>(null);
  // What was painted for another drawing is not shown over this one.
  const sharp = painted?.content === content ? painted : null;
  const wanted = useMemo(
    () => sharperOf(seen, sheet, perMm),
    [seen, sheet, perMm]
  );
  const svgOf = useEffectEvent(drawn);
  const isServed = useEffectEvent(
    (part: SeenPart): boolean =>
      sharp !== null &&
      seen !== null &&
      serves(sharp, partAround(seen, sheet, 0), part.perMm)
  );
  /** The drawing is written out once for all its parts. */
  const writtenRef = useRef<{ content: unknown; drawing: PosterDrawing }>(null);
  useEffect(() => {
    let current = wanted !== null && !isServed(wanted);
    const paint = async (part: SeenPart) => {
      const svg = current ? svgOf() : null;
      if (!svg) {
        return;
      }
      let written = writtenRef.current;
      if (!written || written.content !== content) {
        written = { content, drawing: drawingOfSvg(svg) };
        writtenRef.current = written;
      }
      const width = part.right - part.left;
      const height = part.bottom - part.top;
      const picture = await written.drawing.paint(
        { height, left: part.left, top: part.top, width },
        Math.max(1, Math.round(width * part.perMm)),
        Math.max(1, Math.round(height * part.perMm))
      );
      if (current) {
        setPainted({ ...part, content, picture });
      } else {
        picture.close();
      }
    };
    if (wanted && current) {
      const before = queueRef.current;
      queueRef.current = run(async () => {
        await before;
        await paint(wanted);
      });
    }
    return () => {
      current = false;
    };
  }, [wanted, content, queueRef]);
  useEffect(
    () => () => {
      painted?.picture.close();
    },
    [painted]
  );
  return seen && !wanted ? null : sharp;
};

/** The parts of both sides in view, once the plan and the canvas rest. */
export const useSeen = (
  scene: UnfoldScene,
  panels: Panels,
  sheet: Sheet,
  scale: number,
  room: Room,
  view: View | null
): { front: SeenPart | null; back: SeenPart | null } => {
  const [seen, setSeen] = useState<{
    front: SeenPart | null;
    back: SeenPart | null;
  }>({ back: null, front: null });
  useEffect(() => {
    const timer = setTimeout(() => {
      if (!view) {
        return;
      }
      const { back, front } = seenOf(
        scene,
        panels,
        panelSize(panels, sheet),
        scale,
        DISTANCE,
        {
          bottom: view.bottom - room.height / 2,
          left: view.left - room.width / 2,
          right: view.right - room.width / 2,
          top: view.top - room.height / 2,
        }
      );
      const sharpAs = (side: typeof front): SeenPart | null =>
        side && {
          ...side,
          perMm: scale * view.zoom * side.nearer * room.ratio,
        };
      setSeen({ back: sharpAs(back), front: sharpAs(front) });
    }, REST_MS);
    return () => {
      clearTimeout(timer);
    };
  }, [scene, panels, sheet, scale, room, view]);
  return seen;
};
