import { Button } from "@ui-sdk/react/button";
import {
  Slider,
  SliderControl,
  SliderIndicator,
  SliderThumb,
  SliderTrack,
} from "@ui-sdk/react/slider";
import {
  createContext,
  memo,
  use,
  useCallback,
  useEffect,
  useLayoutEffect,
  useMemo,
  useRef,
  useState,
} from "react";
import type { PointerEvent, RefObject } from "react";

import {
  createCanvasController,
  prefersReducedMotion,
} from "../../components/canvas/canvas";
import type { CanvasController } from "../../components/canvas/canvas";
import { Canvas } from "../../components/canvas/canvas-parts";
import { useTranslation } from "../../i18n";
import { motionTokens } from "../../lib/css-token";
import { glide, mix } from "../tree/glide";
import { freePanels } from "./back-parts";
import { panelSize } from "./paper";
import type { Panels } from "./paper";
import { columnOn, scaleIn, stopsOf, unfoldedAt } from "./unfold";
import type { SidePart, UnfoldFace, UnfoldScene } from "./unfold";
import { DISTANCE, useRest, useSide } from "./unfold-sharp";
import type { Room, Sharp, Sheet } from "./unfold-sharp";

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
const HIGH_SHARE = 0.94;
/** From one stop to the next takes this many glides: paper is slower than a panel. */
const GLIDES_A_STOP = 3;
/** How near a stop counts as there. */
const NEAR = 0.02;
const STEP = 0.05;
/** The two sides of a panel lie this far apart, in pixels. */
const SIDES_APART = 0.3;
/** What is painted sharp for a zoom lies over its side, this far out. */
const SHARP_OUT = 0.45;
/** Pixels of the page for a millimetre of paper at its own size. */
const PAPER_PER_MM = 96 / 25.4;
/** The open plan can be brought this close: three times its size on paper. */
const CLOSEST = 3;
/** Every plan can be brought at least this much closer than whole. */
const LEAST_MAX_ZOOM = 4;
/** How dark a panel turned out of the light gets. */
const DARKEST = 0.45;
/** Where the light comes from, across and down. */
const LIGHT = [0.32, 0.3] as const;

const CREASE_SHADE =
  "linear-gradient(90deg, rgb(40 30 20 / 0.16), transparent 3%, transparent 97%, rgb(255 255 255 / 0.2))";

const keyOf = (column: number, row: number, back: boolean): string =>
  `${back ? "back" : "front"}:${column}:${row}`;

/** A face, or a sharp part of one, as it is moved and shaded. */
interface Moved {
  element: HTMLElement;
  shade: HTMLElement;
  /** Where on its panel it starts, in mm. */
  left: number;
  top: number;
  /** Pixels of the page for a millimetre it is laid out at. */
  drawn: number;
  /** How far out of the paper it lies, in pixels. */
  apart: number;
}

/** What moves with the panels: told when something new is to be put in its place. */
type Movers = Map<string, Moved>;

/** Puts `moved` with the others for as long as it is on the page. */
const useMover = (
  movers: Movers,
  key: string,
  { apart, drawn, left, top }: Omit<Moved, "element" | "shade">
) => {
  const elementRef = useRef<HTMLDivElement>(null);
  const shadeRef = useRef<HTMLSpanElement>(null);
  useLayoutEffect(() => {
    const element = elementRef.current;
    const shade = shadeRef.current;
    if (element && shade) {
      movers.set(key, { apart, drawn, element, left, shade, top });
    }
    return () => {
      movers.delete(key);
    };
  }, [movers, key, apart, drawn, left, top]);
  return { elementRef, shadeRef };
};

/** A panel's part of its side; the back is read from its other end. Moving the plan does not draw it anew. */
const FaceView = ({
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
  picture: ImageBitmap | null;
  sheet: Sheet;
  ground: string;
  faces: Movers;
  /** Pixels of the page for a millimetre: as large as the panel is seen at rest, so its letters are sharp. */
  drawn: number;
  /** Pixels of the screen for one of the page. */
  ratio: number;
}) => {
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const at = columnOn(panels, { back, column });
  useLayoutEffect(() => {
    const canvas = canvasRef.current;
    if (!(canvas && picture)) {
      return;
    }
    const wide = picture.width / panels.columns;
    const high = picture.height / panels.rows;
    const shown = panelSize(panels, sheet).width * drawn;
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
  }, [picture, sheet, panels, at, row, drawn, ratio]);
  const panel = panelSize(panels, sheet);
  const { elementRef, shadeRef } = useMover(faces, keyOf(column, row, back), {
    apart: SIDES_APART,
    drawn,
    left: 0,
    top: 0,
  });
  return (
    <div
      className="absolute top-0 left-0 origin-top-left backface-hidden"
      ref={elementRef}
      style={{
        background: ground,
        height: panel.height * drawn,
        width: panel.width * drawn,
      }}
    >
      <canvas className="block size-full" ref={canvasRef} />
      <span
        className="absolute inset-0"
        style={{ backgroundImage: CREASE_SHADE }}
      />
      <span
        className="absolute inset-0 bg-[#1a120a] opacity-0"
        ref={shadeRef}
      />
    </div>
  );
};
const Face = memo(FaceView);

/** What `sharp` shows of a panel, `null` if no more than a hair's breadth. */
const partOn = (
  { bottom, left, perMm, right, top }: Sharp,
  panels: Panels,
  panel: Sheet,
  face: { column: number; row: number; back: boolean }
): SidePart | null => {
  const startX = columnOn(panels, face) * panel.width;
  const startY = face.row * panel.height;
  const part = {
    bottom: Math.min(bottom, startY + panel.height),
    left: Math.max(left, startX),
    right: Math.min(right, startX + panel.width),
    top: Math.max(top, startY),
  };
  const hair = 1 / perMm;
  return part.right - part.left > hair && part.bottom - part.top > hair
    ? part
    : null;
};

/**
 * The sharp part of one panel, over its face: laid out at the size it is
 * seen at, so no browser draws it small first and enlarges it.
 */
const SharpFaceView = ({
  bottom,
  faces,
  left,
  mover,
  ratio,
  right,
  sharp,
  startX,
  startY,
  top,
  wide,
}: SidePart & {
  faces: Movers;
  /** Its key among the movers. */
  mover: string;
  ratio: number;
  sharp: Sharp;
  /** Where its panel starts on the side, and how wide that is, in mm. */
  startX: number;
  startY: number;
  wide: number;
}) => {
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const width = right - left;
  const height = bottom - top;
  const drawn = sharp.perMm / ratio;
  useLayoutEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) {
      return;
    }
    canvas.width = Math.max(1, Math.round(width * sharp.perMm));
    canvas.height = Math.max(1, Math.round(height * sharp.perMm));
    canvas
      .getContext("2d")
      ?.drawImage(
        sharp.picture,
        (left - sharp.left) * sharp.perMm,
        (top - sharp.top) * sharp.perMm,
        width * sharp.perMm,
        height * sharp.perMm,
        0,
        0,
        canvas.width,
        canvas.height
      );
  }, [sharp, left, top, width, height]);
  const { elementRef, shadeRef } = useMover(faces, mover, {
    apart: SHARP_OUT,
    drawn,
    left: left - startX,
    top: top - startY,
  });
  return (
    <div
      className="absolute top-0 left-0 origin-top-left overflow-hidden backface-hidden"
      data-slot="plan-sharp"
      ref={elementRef}
      style={{ height: height * drawn, width: width * drawn }}
    >
      <canvas className="block size-full" ref={canvasRef} />
      <span
        className="absolute inset-y-0"
        style={{
          backgroundImage: CREASE_SHADE,
          left: (startX - left) * drawn,
          width: wide * drawn,
        }}
      />
      <span
        className="absolute inset-0 bg-[#1a120a] opacity-0"
        ref={shadeRef}
      />
    </div>
  );
};
const SharpFace = memo(SharpFaceView);

const matrixOf = (
  { across, corner, down, out }: UnfoldFace,
  middle: readonly number[],
  scale: number,
  { apart, drawn, left, top }: Moved
): string => {
  const scaled = (vector: readonly number[]) =>
    vector.map((value) => ((value * scale) / drawn).toFixed(5)).join(",");
  const place = corner
    .map((value, axis) =>
      (
        (value +
          (across[axis] ?? 0) * left +
          (down[axis] ?? 0) * top -
          (middle[axis] ?? 0)) *
          scale +
        (out[axis] ?? 0) * apart
      ).toFixed(3)
    )
    .join(",");
  return `matrix3d(${scaled(across)},0,${scaled(down)},0,${scaled(out)},0,${place},1)`;
};

/** Where the plan is on its way, moved by hand, by a stop's button or by keys. */
const useWay = (last: number) => {
  const [at, setAt] = useState(0);
  const breakOff = useRef<() => void>(null);
  const stop = () => {
    breakOff.current?.();
  };
  useEffect(
    () => () => {
      breakOff.current?.();
    },
    []
  );
  const held = Math.min(at, last);
  return {
    at: held,
    glideTo: (to: number) => {
      stop();
      const length = motionTokens().glide * GLIDES_A_STOP * Math.abs(to - held);
      if (prefersReducedMotion() || length === 0) {
        setAt(to);
        return;
      }
      breakOff.current = glide(
        (progress) => {
          setAt(mix(held, to, progress));
        },
        () => {
          setAt(to);
        },
        length
      );
    },
    put: (next: number) => {
      stop();
      setAt(Math.min(last, Math.max(0, next)));
    },
  };
};

/**
 * Dragged across the whole stage, the plan opens and turns fully; dragged
 * back it closes. Only while it shows whole: brought closer, a drag moves it
 * under the frame. The canvas holds the pointer, so this listens around it.
 */
const useDrag = (at: number, last: number, put: (at: number) => void) => {
  const begun = useRef<{ x: number; at: number } | null>(null);
  const end = () => {
    begun.current = null;
  };
  return {
    onPointerCancel: end,
    onPointerDown: (event: PointerEvent<HTMLElement>) => {
      const { target } = event;
      const onPlan =
        target instanceof Element &&
        target.closest('[data-slot="canvas"][data-whole]') !== null &&
        target.closest('[data-slot="toolbar"]') === null;
      // A second finger makes it a pinch.
      begun.current =
        onPlan && event.isPrimary && event.button === 0
          ? { at, x: event.clientX }
          : null;
    },
    onPointerMove: (event: PointerEvent<HTMLElement>) => {
      const from = begun.current;
      if (from && event.isPrimary) {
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
  sheet: Sheet,
  room: { width: number; height: number }
): number => {
  const panel = panelSize(panels, sheet);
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

interface PlanDrawings {
  /** The front as drawn in the page. */
  frontRef: RefObject<SVGSVGElement | null>;
  /** The backs; the first one is shown. */
  backsRef: RefObject<HTMLElement | null>;
  /** What each side shows: another value paints it anew. */
  front: unknown;
  back: unknown;
  /** The paper's colour, there until the pictures are. */
  ground: string;
}

/** How far the plan is open: only its panels follow, not the canvas. */
const AtContext = createContext(0);

/** The plan itself, in the middle of the canvas: its panels in space. */
const PlanStage = ({
  back,
  backsRef,
  front,
  frontRef,
  ground,
  label,
  panels,
  room,
  sheet,
  whole,
}: PlanDrawings & {
  label: string;
  panels: Panels;
  room: Room;
  sheet: Sheet;
  /** The canvas's zoom at which the stage fills its frame. */
  whole: number;
}) => {
  const at = use(AtContext);
  const stageRef = useRef<HTMLDivElement>(null);
  const faces = useMemo((): Movers => new Map(), []);
  // Pixels a millimetre is painted with: closed, the plan is seen largest.
  // Whole steps, so that a window made larger does not paint both sides
  // with every pixel.
  const perMm = useMemo(
    () =>
      Math.min(
        Math.ceil(
          scaleOf(unfoldedAt(panels, sheet, 0), panels, sheet, room) *
            room.ratio
        ),
        Math.sqrt(MOST_PIXELS / Math.max(1, sheet.width * sheet.height))
      ),
    [panels, sheet, room]
  );
  const scene = useMemo(
    () => unfoldedAt(panels, sheet, at),
    [panels, sheet, at]
  );
  const scale = scaleOf(scene, panels, sheet, room);
  const rest = useRest(stageRef, scene, panels, sheet, scale, room.ratio);
  const sizes = {
    // A panel is drawn from its side's picture at the size it has unzoomed.
    drawnMm: Math.min(perMm, rest.drawn * room.ratio),
    perMm,
  };
  const queueRef = useRef(Promise.resolve());
  const frontOf = useCallback(() => frontRef.current, [frontRef]);
  const backOf = useCallback(
    () => backsRef.current?.querySelector("svg"),
    [backsRef]
  );
  const frontSide = useSide(frontOf, sheet, front, sizes, rest.front, queueRef);
  const backSide = useSide(backOf, sheet, back, sizes, rest.back, queueRef);
  const panel = panelSize(panels, sheet);
  // Each time, as a face or a sharp part of one may be new and has no place yet.
  useLayoutEffect(() => {
    for (const face of scene.faces) {
      const key = keyOf(face.column, face.row, face.back);
      const [x, y, z] = face.out;
      const dark = DARKEST * (1 - (z - x * LIGHT[0] - y * LIGHT[1]));
      for (const moved of [faces.get(key), faces.get(`sharp:${key}`)]) {
        if (moved) {
          moved.element.style.transform = matrixOf(
            face,
            scene.middle,
            scale,
            moved
          );
          moved.shade.style.setProperty(
            "opacity",
            Math.min(DARKEST, Math.max(0, dark)).toFixed(3)
          );
        }
      }
    }
  });
  return (
    <div
      aria-busy={!(frontSide.ready && backSide.ready)}
      aria-label={label}
      className="absolute cursor-grab active:cursor-grabbing"
      ref={stageRef}
      // oxlint-disable-next-line jsx-a11y/prefer-tag-over-role -- panels moved in space make one picture; no element stands for that
      role="img"
      style={{
        height: room.height,
        left: -room.width / 2,
        perspective: `${DISTANCE}px`,
        top: -room.height / 2,
        transform: `scale(${1 / whole})`,
        width: room.width,
      }}
    >
      <div className="absolute top-1/2 left-1/2 transform-3d">
        {freePanels(panels, false).flatMap(({ column, row }) =>
          [false, true].flatMap((turned) => {
            const key = keyOf(column, row, turned);
            const { picture, sharp } = turned ? backSide : frontSide;
            const part =
              sharp &&
              partOn(sharp, panels, panel, { back: turned, column, row });
            return [
              <Face
                back={turned}
                column={column}
                drawn={rest.drawn}
                faces={faces}
                ground={ground}
                key={key}
                panels={panels}
                ratio={room.ratio}
                picture={picture}
                row={row}
                sheet={sheet}
              />,
              sharp && part ? (
                <SharpFace
                  {...part}
                  faces={faces}
                  key={`sharp:${key}`}
                  mover={`sharp:${key}`}
                  ratio={room.ratio}
                  sharp={sharp}
                  startX={
                    columnOn(panels, { back: turned, column }) * panel.width
                  }
                  startY={row * panel.height}
                  wide={panel.width}
                />
              ) : null,
            ];
          })
        )}
      </div>
    </div>
  );
};

/** The room the plan has, `null` until it is measured. */
const useRoom = (frameRef: RefObject<HTMLElement | null>): Room | null => {
  const [room, setRoom] = useState<Room | null>(null);
  useLayoutEffect(() => {
    const frame = frameRef.current;
    const measure = () => {
      const height = frame?.clientHeight ?? 0;
      const width = frame?.clientWidth ?? 0;
      const ratio = globalThis.devicePixelRatio || 1;
      if (width > 0 && height > 0) {
        setRoom((before) =>
          before?.width === width &&
          before.height === height &&
          before.ratio === ratio
            ? before
            : { height, ratio, width }
        );
      }
    };
    measure();
    const observer = new ResizeObserver(measure);
    if (frame) {
      observer.observe(frame);
    }
    // Another screen has other pixels: the frame keeps its size there.
    window.addEventListener("resize", measure);
    return () => {
      window.removeEventListener("resize", measure);
      observer.disconnect();
    };
  }, [frameRef]);
  return room;
};

/** The canvas the plan lies on, as large as its frame. */
const PlanCanvasView = ({
  label,
  panels,
  sheet,
  controller,
  ...drawings
}: PlanDrawings & {
  controller: CanvasController;
  label: string;
  panels: Panels;
  sheet: Sheet;
}) => {
  const { t } = useTranslation("common");
  const frameRef = useRef<HTMLDivElement>(null);
  const room = useRoom(frameRef);
  /*
   * The canvas counts in pixels of the plan at its size on paper, from the
   * middle: a frame that gets larger, as for the full view, does not move or
   * enlarge what was brought closer. `whole` is the zoom at which the open
   * plan fills the frame, and the stage always is the frame at that zoom.
   */
  const whole = useMemo(() => {
    // The last stop shows the back, the one before it the open front.
    const open = stopsOf(panels).length - 2;
    return room
      ? scaleOf(unfoldedAt(panels, sheet, open), panels, sheet, room) /
          PAPER_PER_MM
      : 1;
  }, [panels, sheet, room]);
  const bounds = useMemo(() => {
    const right = (room?.width ?? 0) / 2 / whole;
    const bottom = (room?.height ?? 0) / 2 / whole;
    return { bottom, left: -right, right, top: -bottom };
  }, [room, whole]);
  const maxZoom = Math.max(LEAST_MAX_ZOOM * whole, CLOSEST);
  return (
    <div className="absolute inset-0" ref={frameRef}>
      {room ? (
        <Canvas
          bounds={bounds}
          controller={controller}
          description={t("canvas.pictureHint")}
          fitMaxZoom={maxZoom}
          // The plan leaves its own room around it.
          fitPadding={0}
          label={label}
          maxZoom={maxZoom}
          picture
          wheelZooms
        >
          <PlanStage
            {...drawings}
            label={label}
            panels={panels}
            room={room}
            sheet={sheet}
            whole={whole}
          />
        </Canvas>
      ) : null}
    </div>
  );
};
const PlanCanvas = memo(PlanCanvasView);

/**
 * The plan folded up, to open and turn over by dragging, with a slider or
 * by its stops, and to be zoomed like a scan: brought closer, a drag moves
 * it. Both sides are painted once from their drawings in the page, and once
 * more what a zoom brings close; opening only moves the panels.
 */
export const FoldedPlan = ({
  height,
  label,
  panels,
  width,
  ...drawings
}: PlanDrawings & {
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
  const controller = useMemo(() => createCanvasController(), []);
  // The rail runs from the middle of the first stop's button to the last's.
  const inset = `${(100 / stops.length / 2).toFixed(3)}%`;
  return (
    <div className="flex h-full flex-col">
      <div {...drag} className="relative min-h-0 flex-1">
        <AtContext value={at}>
          <PlanCanvas
            {...drawings}
            controller={controller}
            label={label}
            panels={panels}
            sheet={sheet}
          />
        </AtContext>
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
                // Whoever goes on to a stop wants to see it, not a corner.
                controller.fit();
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
