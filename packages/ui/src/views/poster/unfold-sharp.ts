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
 * How the two sides of the folded plan become pictures: each once as a whole,
 * and what a zoom brings close once more at the size it is seen at, where
 * the picture of the whole side would be coarse.
 */

/** From how far away the plan is seen, in pixels. */
export const DISTANCE = 2600;
/** This long after the last move the panels are drawn at the size they rest in. */
const REST_MS = 120;
/** The part in view is painted at this many pixels at most, for each side. */
const SHARP_PIXELS = 12_000_000;
/** Painted beyond the view, as a share of it: room to move before the next. */
const SHARP_MARGIN = 0.15;
/** Up to this much larger than it is drawn, a panel still looks sharp. */
const LITTLE_LARGER = 1.2;
/** A sharp part this much too coarse, or too fine, is painted anew. */
const COARSE = 1.05;
const FINE = 1.4;
/** A size this near to the one drawn looks as sharp: nothing is drawn anew. */
const SHARP_ENOUGH = 0.01;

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

/** A part of a side, at `perMm` pixels of the screen for a millimetre. */
type SeenPart = SidePart & { perMm: number };

/** What to paint of a side, and what of it has to be there. */
interface Wanted extends SeenPart {
  inView: SidePart;
}

/** One side as it is drawn in the page. */
interface PlanSide {
  /** What it shows: another value is another drawing. */
  content: unknown;
  /** Written out once for all that is painted of it; `null` for a blank side. */
  drawing: () => PosterDrawing | null;
  /** Lets go of what was written out: it could not be painted. */
  forget: () => void;
}

/** A part of a side as a picture, `null` where the side is blank. */
interface Painted extends SeenPart {
  side: PlanSide;
  picture: ImageBitmap | null;
}

/** The part of a side in view, painted for the size it is seen at. */
export interface Sharp extends SeenPart {
  picture: ImageBitmap;
}

/** `seen` with room around it to move, within the sheet. */
const partAround = (seen: SidePart, sheet: Sheet, margin: number): SidePart => {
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
  sheet: Sheet,
  perMm: number
): Wanted | null => {
  if (!seen) {
    return null;
  }
  const part = partAround(seen, sheet, SHARP_MARGIN);
  const area = (part.right - part.left) * (part.bottom - part.top);
  const fine = Math.min(
    seen.perMm,
    Math.sqrt(SHARP_PIXELS / Math.max(1, area))
  );
  return fine > perMm * LITTLE_LARGER
    ? { ...part, inView: partAround(seen, sheet, 0), perMm: fine }
    : null;
};

/** Whether `part` shows all that is in view, neither coarser nor far finer than wanted. */
const serves = (part: SeenPart, { inView, perMm }: Wanted): boolean =>
  part.left <= inView.left &&
  part.top <= inView.top &&
  part.right >= inView.right &&
  part.bottom >= inView.bottom &&
  part.perMm * COARSE >= perMm &&
  part.perMm <= perMm * FINE;

/**
 * The picture of the part `wanted` of a side; the one before stays until it
 * is there. Nothing is painted while what is there, or on its way, serves.
 * All paint one after the other in `queueRef`, so only one is held twice.
 */
const usePainted = (
  side: PlanSide,
  wanted: Wanted | null,
  queueRef: RefObject<Promise<void>>
): Painted | null => {
  const [painted, setPainted] = useState<Painted | null>(null);
  if (painted && !wanted) {
    // Pictures are large: none is kept that nothing shows.
    setPainted(null);
  }
  const askedRef = useRef<{ side: PlanSide; part: Wanted }>(null);
  useEffect(() => {
    if (!wanted) {
      askedRef.current = null;
      return;
    }
    const before = askedRef.current;
    if (before?.side === side && serves(before.part, wanted)) {
      return;
    }
    const asked = { part: wanted, side };
    askedRef.current = asked;
    const paint = async () => {
      if (askedRef.current !== asked) {
        return;
      }
      const { bottom, left, perMm, right, top } = wanted;
      const [width, height] = [right - left, bottom - top];
      const picture =
        (await side
          .drawing()
          ?.paint(
            { height, left, top, width },
            Math.max(1, Math.round(width * perMm)),
            Math.max(1, Math.round(height * perMm))
          )) ?? null;
      if (askedRef.current === asked) {
        setPainted({ bottom, left, perMm, picture, right, side, top });
      } else {
        picture?.close();
      }
    };
    const queue = queueRef.current;
    queueRef.current = run(async () => {
      await queue;
      try {
        await paint();
      } catch (error) {
        // The next one asked for tries again, from the start.
        side.forget();
        if (askedRef.current === asked) {
          askedRef.current = null;
        }
        throw error;
      }
    });
  }, [side, wanted, queueRef]);
  useEffect(
    () => () => {
      askedRef.current = null;
    },
    []
  );
  // Let go of once the next one stands, and with the view.
  useEffect(
    () => () => {
      painted?.picture?.close();
    },
    [painted]
  );
  return painted;
};

/**
 * One side of the plan as pictures: the whole of it at `perMm` pixels a
 * millimetre, and over it what is in view, sharper than the panels are drawn
 * (`drawnMm`), where they are too coarse. `ready` once the whole shows
 * `content`.
 */
export const useSide = (
  drawn: () => SVGSVGElement | null | undefined,
  sheet: Sheet,
  content: unknown,
  { perMm, drawnMm }: { perMm: number; drawnMm: number },
  seen: SeenPart | null,
  queueRef: RefObject<Promise<void>>
): { picture: ImageBitmap | null; ready: boolean; sharp: Sharp | null } => {
  const side = useMemo((): PlanSide => {
    let drawing: PosterDrawing | null = null;
    return {
      content,
      drawing: () => {
        const svg = drawing ? null : drawn();
        drawing = svg ? drawingOfSvg(svg) : drawing;
        return drawing;
      },
      forget: () => {
        drawing = null;
      },
    };
  }, [content, drawn]);
  const all = useMemo((): Wanted => {
    const whole = { bottom: sheet.height, left: 0, right: sheet.width, top: 0 };
    return { ...whole, inView: whole, perMm };
  }, [sheet, perMm]);
  const close = useMemo(
    () => sharperOf(seen, sheet, drawnMm),
    [seen, sheet, drawnMm]
  );
  const whole = usePainted(side, all, queueRef);
  const part = usePainted(side, close, queueRef);
  // What was painted of another drawing is not shown over this one.
  const sharp = useMemo((): Sharp | null => {
    const picture = part?.side === side ? part.picture : null;
    return part && picture ? { ...part, picture } : null;
  }, [part, side]);
  return {
    picture: whole?.picture ?? null,
    ready: whole?.side === side,
    sharp,
  };
};

/** The plan as it last came to rest. */
interface Rest {
  /** Pixels of the page for a millimetre, before the canvas's zoom. */
  drawn: number;
  /** The parts of its sides in view. */
  front: SeenPart | null;
  back: SeenPart | null;
}

/**
 * How large the plan is and what is in view of it, each time it and the
 * canvas have come to rest. Read from the page, where a glide or a gesture
 * has really arrived.
 */
export const useRest = (
  stageRef: RefObject<HTMLElement | null>,
  scene: UnfoldScene,
  panels: Panels,
  sheet: Sheet,
  scale: number,
  ratio: number
): Rest => {
  const [rest, setRest] = useState<Rest>({
    back: null,
    drawn: scale,
    front: null,
  });
  const read = useEffectEvent((stage: HTMLElement, frame: Element) => {
    const shown = stage.getBoundingClientRect();
    const seen = frame.getBoundingClientRect();
    const zoom = shown.width / Math.max(1, stage.offsetWidth);
    // From the middle of the stage, in its own pixels.
    const x = (shown.left + shown.right) / 2;
    const y = (shown.top + shown.bottom) / 2;
    const { back, front } = seenOf(
      scene,
      panels,
      panelSize(panels, sheet),
      scale,
      DISTANCE,
      {
        bottom: (seen.bottom - y) / zoom,
        left: (seen.left - x) / zoom,
        right: (seen.right - x) / zoom,
        top: (seen.top - y) / zoom,
      }
    );
    const sharpAs = (side: typeof front): SeenPart | null =>
      side && { ...side, perMm: scale * zoom * side.nearer * ratio };
    setRest(({ drawn }) => ({
      back: sharpAs(back),
      drawn: Math.abs(scale / drawn - 1) < SHARP_ENOUGH ? drawn : scale,
      front: sharpAs(front),
    }));
  });
  /** Waits for the rest anew, now that the plan is another. */
  const laterRef = useRef<(plan: unknown) => void>(null);
  useEffect(() => {
    const stage = stageRef.current;
    const frame = stage?.closest('[data-slot="canvas"]');
    const world = stage?.closest<HTMLElement>('[data-slot="canvas-world"]');
    let timer = 0;
    const settle = () => {
      if (world?.dataset.gliding !== undefined) {
        later();
      } else if (stage && frame) {
        read(stage, frame);
      }
    };
    const later = () => {
      clearTimeout(timer);
      timer = window.setTimeout(settle, REST_MS);
    };
    laterRef.current = later;
    const moved = new MutationObserver(later);
    const resized = new ResizeObserver(later);
    if (stage && world) {
      moved.observe(world, { attributeFilter: ["style", "data-gliding"] });
      resized.observe(stage);
    }
    return () => {
      laterRef.current = null;
      clearTimeout(timer);
      moved.disconnect();
      resized.disconnect();
    };
  }, [stageRef]);
  const plan = useMemo(
    () => ({ panels, ratio, scale, scene, sheet }),
    [panels, ratio, scale, scene, sheet]
  );
  useEffect(() => {
    laterRef.current?.(plan);
  }, [plan]);
  return rest;
};
