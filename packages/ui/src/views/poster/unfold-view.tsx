import { Button } from "@ui-sdk/react/button";
import {
  Slider,
  SliderControl,
  SliderIndicator,
  SliderThumb,
  SliderTrack,
} from "@ui-sdk/react/slider";
import { useEffect, useLayoutEffect, useMemo, useRef, useState } from "react";
import type { PointerEvent, RefObject } from "react";

import { prefersReducedMotion } from "../../components/canvas/canvas";
import { useTranslation } from "../../i18n";
import { motionTokens } from "../../lib/css-token";
import { run } from "../../lib/run";
import { drawingOfSvg } from "./export";
import type { Panels } from "./paper";
import { scaleIn, stopsOf, unfoldedAt } from "./unfold";
import type { UnfoldFace, UnfoldScene } from "./unfold";

/*
 * The folded plan in the hand, on the page: closed it shows its cover, and
 * it opens the way the paper does. Only the preview has it; the file and
 * the print are the flat sheet.
 */

/** A side is painted at this many pixels at most: what a canvas on an iPhone still takes. */
const MOST_PIXELS = 16_000_000;
/** The closed plan takes this much of the stage's height. */
const CLOSED_SHARE = 0.74;
const WIDE_SHARE = 0.92;
/** Before the stage is measured, panels still have a size. */
const LEAST_DRAWN = 0.1;
/** From how far away the plan is seen, in pixels. */
const DISTANCE = 2600;
/** This long after the last move the panels are drawn at the size they rest in. */
const REST_MS = 120;
/** A size this near to the one drawn looks as sharp: nothing is drawn anew. */
const SHARP_ENOUGH = 0.01;
const HIGH_SHARE = 0.94;
/** From one stop to the next takes this many glides: paper is slower than a panel. */
const GLIDES_A_STOP = 3;
/** How near a stop counts as there. */
const NEAR = 0.02;
const STEP = 0.05;
/** The two sides of a panel lie this far apart, in pixels. */
const SIDES_APART = 0.3;
/** How dark a panel turned out of the light gets. */
const DARKEST = 0.45;
/** Where the light comes from, across and down. */
const LIGHT = [0.32, 0.3] as const;

const CREASE_SHADE =
  "linear-gradient(90deg, rgb(40 30 20 / 0.16), transparent 3%, transparent 97%, rgb(255 255 255 / 0.2))";

/** The front or back of the sheet as a picture, `null` for a blank back. */
type Side = ImageBitmap | null;
interface Sides {
  front: Side;
  back: Side;
  /** What they were painted from. */
  content: unknown;
}

const paintedSide = async (
  svg: SVGSVGElement | null,
  { width, height }: { width: number; height: number },
  perMm: number
): Promise<Side> =>
  svg
    ? await drawingOfSvg(svg).paint(
        { height, left: 0, top: 0, width },
        Math.round(width * perMm),
        Math.round(height * perMm)
      )
    : null;

/** Both sides painted from their drawings in the page at `density` pixels a millimetre, anew when `content` changes. */
const useSides = (
  frontRef: RefObject<SVGSVGElement | null>,
  backsRef: RefObject<HTMLElement | null>,
  sheet: { width: number; height: number },
  content: unknown,
  density: number
): Sides | null => {
  const [sides, setSides] = useState<Sides | null>(null);
  const { width, height } = sheet;
  useEffect(() => {
    let current = density > 0;
    void run(async () => {
      if (!current) {
        return;
      }
      const perMm = Math.min(
        density,
        Math.sqrt(MOST_PIXELS / Math.max(1, width * height))
      );
      const front = await paintedSide(
        frontRef.current,
        { height, width },
        perMm
      );
      const back = await paintedSide(
        backsRef.current?.querySelector("svg") ?? null,
        { height, width },
        perMm
      );
      if (current) {
        setSides({ back, content, front });
      }
    });
    return () => {
      current = false;
    };
  }, [frontRef, backsRef, width, height, content, density]);
  return sides;
};

const keyOf = (column: number, row: number, back: boolean): string =>
  `${back ? "back" : "front"}:${column}:${row}`;

/** A panel's part of its side; the back is read from its other end. */
const Face = ({
  column,
  row,
  back,
  panels,
  picture,
  sheet,
  ground,
  faces,
  drawn,
  ratio,
}: {
  column: number;
  row: number;
  back: boolean;
  panels: Panels;
  picture: Side;
  sheet: { width: number; height: number };
  ground: string;
  faces: Map<string, HTMLElement>;
  /** Pixels of the page for a millimetre: as large as the panel is seen at rest, so its letters are sharp. */
  drawn: number;
  /** Pixels of the screen for one of the page. */
  ratio: number;
}) => {
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const at = back ? panels.columns - 1 - column : column;
  useLayoutEffect(() => {
    const canvas = canvasRef.current;
    if (!(canvas && picture)) {
      return;
    }
    const wide = picture.width / panels.columns;
    const high = picture.height / panels.rows;
    const shown = (sheet.width / panels.columns) * drawn;
    const share = Math.min(1, (shown * ratio) / wide);
    canvas.width = Math.ceil(wide * share);
    canvas.height = Math.ceil(high * share);
    const context = canvas.getContext("2d");
    if (context) {
      context.imageSmoothingQuality = "high";
      context.drawImage(
        picture,
        at * wide,
        row * high,
        wide,
        high,
        0,
        0,
        canvas.width,
        canvas.height
      );
    }
  }, [
    picture,
    sheet.width,
    panels.columns,
    panels.rows,
    at,
    row,
    drawn,
    ratio,
  ]);
  const key = keyOf(column, row, back);
  return (
    <div
      className="absolute top-0 left-0 origin-top-left backface-hidden"
      ref={(element) => {
        if (element) {
          faces.set(key, element);
        }
        return () => {
          faces.delete(key);
        };
      }}
      style={{
        background: ground,
        height: (sheet.height / panels.rows) * drawn,
        width: (sheet.width / panels.columns) * drawn,
      }}
    >
      <canvas className="block size-full" ref={canvasRef} />
      <span
        className="absolute inset-0"
        style={{ backgroundImage: CREASE_SHADE }}
      />
      <span className="absolute inset-0 bg-[#1a120a] opacity-0" data-shade="" />
    </div>
  );
};

const matrixOf = (
  { across, corner, down, out }: UnfoldFace,
  middle: readonly number[],
  scale: number,
  drawn: number
): string => {
  const scaled = (vector: readonly number[]) =>
    vector.map((value) => ((value * scale) / drawn).toFixed(5)).join(",");
  const place = corner
    .map((value, axis) =>
      (
        (value - (middle[axis] ?? 0)) * scale +
        (out[axis] ?? 0) * SIDES_APART
      ).toFixed(3)
    )
    .join(",");
  return `matrix3d(${scaled(across)},0,${scaled(down)},0,${scaled(out)},0,${place},1)`;
};

/** Where the plan is on its way, moved by hand, by a stop's button or by keys. */
const useWay = (last: number) => {
  const [at, setAt] = useState(0);
  const frame = useRef(0);
  const stop = () => {
    cancelAnimationFrame(frame.current);
  };
  useEffect(
    () => () => {
      cancelAnimationFrame(frame.current);
    },
    []
  );
  const held = Math.min(at, last);
  return {
    at: held,
    glideTo: (to: number) => {
      stop();
      const { glide, moveAt } = motionTokens();
      const length = glide * GLIDES_A_STOP * Math.abs(to - held);
      if (prefersReducedMotion() || length === 0) {
        setAt(to);
        return;
      }
      const started = performance.now();
      const tick = (now: number) => {
        const time = Math.min(1, Math.max(0, (now - started) / length));
        setAt(time === 1 ? to : held + (to - held) * moveAt(time));
        if (time < 1) {
          frame.current = requestAnimationFrame(tick);
        }
      };
      frame.current = requestAnimationFrame(tick);
    },
    put: (next: number) => {
      stop();
      setAt(Math.min(last, Math.max(0, next)));
    },
  };
};

/** Dragged across the whole stage, the plan opens and turns fully; dragged back it closes. */
const useDrag = (at: number, last: number, put: (at: number) => void) => {
  const begun = useRef<{ x: number; at: number } | null>(null);
  const end = () => {
    begun.current = null;
  };
  return {
    onPointerCancel: end,
    onPointerDown: (event: PointerEvent<HTMLElement>) => {
      if (event.button === 0) {
        event.currentTarget.setPointerCapture(event.pointerId);
        begun.current = { at, x: event.clientX };
      }
    },
    onPointerMove: (event: PointerEvent<HTMLElement>) => {
      const from = begun.current;
      if (from) {
        const { clientWidth } = event.currentTarget;
        const share = (event.clientX - from.x) / Math.max(1, clientWidth);
        put(from.at + share * last);
      }
    },
    onPointerUp: end,
  };
};

/** Pixels of the page for a millimetre of the plan, as it is seen now. */
const scaleOf = (
  scene: UnfoldScene,
  panels: Panels,
  sheet: { width: number; height: number },
  room: { width: number; height: number }
): number => {
  const panel = {
    height: sheet.height / panels.rows,
    width: sheet.width / panels.columns,
  };
  if (room.width <= 0 || room.height <= 0) {
    return LEAST_DRAWN;
  }
  return Math.min(
    scaleIn(
      scene,
      panel,
      { height: room.height * HIGH_SHARE, width: room.width * WIDE_SHARE },
      DISTANCE
    ),
    (room.height * CLOSED_SHARE) / panel.height
  );
};

/** `scale` once it has come to rest: what is moving is not drawn anew. */
const useRested = (scale: number): number => {
  const [rested, setRested] = useState(LEAST_DRAWN);
  useEffect(() => {
    const timer = setTimeout(() => {
      setRested((current) =>
        Math.abs(scale / current - 1) < SHARP_ENOUGH ? current : scale
      );
    }, REST_MS);
    return () => {
      clearTimeout(timer);
    };
  }, [scale]);
  return rested === LEAST_DRAWN ? scale : rested;
};

/**
 * The plan folded up, to open and turn over by dragging, with a slider or
 * by its stops. Both sides are painted once from their drawings in the
 * page; opening only moves the panels.
 */
export const FoldedPlan = ({
  backsRef,
  content,
  frontRef,
  ground,
  height,
  label,
  panels,
  width,
}: {
  /** The front as drawn in the page. */
  frontRef: RefObject<SVGSVGElement | null>;
  /** The backs; the first one is shown. */
  backsRef: RefObject<HTMLElement | null>;
  /** What they show: another value paints them anew. */
  content: unknown;
  /** The paper's colour, there until the pictures are. */
  ground: string;
  height: number;
  label: string;
  panels: Panels;
  width: number;
}) => {
  const { t } = useTranslation("poster");
  const stops = stopsOf(panels);
  const last = stops.length - 1;
  const { at, glideTo, put } = useWay(last);
  const drag = useDrag(at, last, put);
  const sheet = useMemo(() => ({ height, width }), [height, width]);
  const stageRef = useRef<HTMLDivElement>(null);
  const faces = useMemo(() => new Map<string, HTMLElement>(), []);
  const [room, setRoom] = useState({ height: 0, ratio: 1, width: 0 });
  useLayoutEffect(() => {
    const stage = stageRef.current;
    const measure = () => {
      setRoom({
        height: stage?.clientHeight ?? 0,
        ratio: globalThis.devicePixelRatio || 1,
        width: stage?.clientWidth ?? 0,
      });
    };
    measure();
    const observer = new ResizeObserver(measure);
    if (stage) {
      observer.observe(stage);
    }
    // Another screen has other pixels: the stage keeps its size there.
    window.addEventListener("resize", measure);
    return () => {
      window.removeEventListener("resize", measure);
      observer.disconnect();
    };
  }, []);
  // Closed, the plan is seen largest. Whole steps, so that a window made
  // larger does not paint both sides with every pixel.
  const density = useMemo(
    () =>
      room.width > 0
        ? Math.ceil(
            scaleOf(unfoldedAt(panels, sheet, 0), panels, sheet, room) *
              room.ratio
          )
        : 0,
    [panels, sheet, room]
  );
  const sides = useSides(frontRef, backsRef, sheet, content, density);
  const scene = useMemo(
    () => unfoldedAt(panels, sheet, at),
    [panels, sheet, at]
  );
  const scale = scaleOf(scene, panels, sheet, room);
  const drawn = useRested(scale);
  useLayoutEffect(() => {
    for (const face of scene.faces) {
      const element = faces.get(keyOf(face.column, face.row, face.back));
      if (element) {
        element.style.transform = matrixOf(face, scene.middle, scale, drawn);
        const [x, y, z] = face.out;
        const dark = DARKEST * (1 - (z - x * LIGHT[0] - y * LIGHT[1]));
        element
          .querySelector<HTMLElement>("[data-shade]")
          ?.style.setProperty(
            "opacity",
            Math.min(DARKEST, Math.max(0, dark)).toFixed(3)
          );
      }
    }
  }, [drawn, faces, scale, scene]);
  const cells = Array.from(
    { length: panels.columns * panels.rows },
    (_, index) => ({
      column: index % panels.columns,
      row: Math.floor(index / panels.columns),
    })
  );
  // The rail runs from the middle of the first stop's button to the last's.
  const inset = `${(100 / stops.length / 2).toFixed(3)}%`;
  return (
    <div className="flex h-full flex-col">
      <div
        {...drag}
        aria-busy={sides?.content !== content}
        aria-label={label}
        className="relative min-h-0 flex-1 cursor-grab touch-pan-y overflow-hidden select-none active:cursor-grabbing"
        ref={stageRef}
        // oxlint-disable-next-line jsx-a11y/prefer-tag-over-role -- panels moved in space make one picture; no element stands for that
        role="img"
        style={{ perspective: `${DISTANCE}px` }}
      >
        <div className="absolute top-1/2 left-1/2 transform-3d">
          {cells.flatMap(({ column, row }) =>
            [false, true].map((back) => (
              <Face
                back={back}
                column={column}
                drawn={drawn}
                faces={faces}
                ground={ground}
                key={keyOf(column, row, back)}
                panels={panels}
                ratio={room.ratio}
                picture={(back ? sides?.back : sides?.front) ?? null}
                row={row}
                sheet={sheet}
              />
            ))
          )}
        </div>
      </div>
      <div className="mx-auto flex w-full max-w-md flex-col gap-1 px-4 pb-4">
        <Slider
          format={(value: number) =>
            t(`plan.unfold.${stops[Math.round(value)] ?? "closed"}`)
          }
          max={last}
          min={0}
          onValueChange={(next: number) => {
            put(next);
          }}
          step={STEP}
          value={at}
        >
          <SliderControl style={{ marginInline: inset, width: "auto" }}>
            <SliderTrack className="bg-[color-mix(in_oklab,currentColor_18%,transparent)]">
              <SliderIndicator />
              <SliderThumb aria-label={t("plan.unfold.label")} />
            </SliderTrack>
          </SliderControl>
        </Slider>
        <div
          className="grid"
          style={{
            gridTemplateColumns: `repeat(${stops.length}, minmax(0, 1fr))`,
          }}
        >
          {stops.map((stop, index) => (
            <Button
              aria-pressed={Math.abs(at - index) < NEAR}
              data-variant="ghost"
              key={stop}
              onClick={() => {
                glideTo(index);
              }}
            >
              {t(`plan.unfold.${stop}`)}
            </Button>
          ))}
        </div>
      </div>
    </div>
  );
};
