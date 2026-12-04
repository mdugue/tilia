// A recording of the app in a browser window: the camera moves over it,
// a pointer and a dragged file are drawn on top, and a caption below says
// what happens. Everything is placed from the marks `scripts/record.ts`
// wrote, so a new recording moves it along.
import { Video } from "@remotion/media";
import {
  interpolate,
  staticFile,
  useCurrentFrame,
  useVideoConfig,
} from "remotion";

import type { Box, Mark, Marks } from "../marks";
import { COLOR, DISPLAY, SANS } from "./brand";
import { GLIDE, progress } from "./motion";

/** Where the camera looks (page pixels) and how close, from a moment of the recording on. */
export interface Shot {
  at: number;
  x: number;
  y: number;
  zoom: number;
}

export interface Caption {
  from: number;
  to: number;
  step: number;
  text: string;
}

/** A file the pointer carries in from outside and drops at the mark `drop`. */
export interface DraggedFile {
  name: string;
  detail: string;
}

const WINDOW = { bar: 44, height: 864, top: 44, width: 1536 };
/** Where on the video the camera's point lands close up: a little above the middle, clear of the caption. */
const FOCUS = { x: 0.5, y: 0.46 };
/** How long a move of the camera takes, from first stir to rest. */
const CAMERA_DRIFT_S = 2.4;
const CAMERA_SAMPLES = 48;
/** How much of the way closer the camera goes than a shot asks. */
const CLOSE_UP = 0.7;
const POINTER_TRAVEL_S = 0.95;
const ASIDE_TRAVEL_S = 0.5;
const CLICK_S = 0.45;
/** Where a dragged file starts, outside the window (page pixels). */
const DRAG_FROM = { x: 1420, y: 820 };

const centerOf = (box: Box): { x: number; y: number } => ({
  x: box.x + box.w / 2,
  y: box.y + box.h / 2,
});

const find = (marks: Mark[], id: string): Mark | undefined =>
  marks.find((entry) => entry.id === id);

/** Where the shots ask the camera to be at `t`, without any way between them. */
const shotAt = (shots: Shot[], t: number, page: Marks["viewport"]): Shot =>
  shots.findLast((shot) => shot.at <= t) ??
  shots[0] ?? { at: 0, x: page.width / 2, y: page.height / 2, zoom: 1 };

/**
 * The camera at time `t` (page pixels). It does not jump from shot to shot
 * but follows them like a hand: each moment is the weighted mean of where
 * the shots ask it to be over `CAMERA_DRIFT_S` around it, the weights
 * falling off softly to both sides. A move thus starts and ends gently,
 * takes about that long, and shots close together melt into one way
 * instead of two jerks. It also comes only part of the way closer than
 * a shot asks (`CLOSE_UP`).
 */
const cameraAt = (shots: Shot[], t: number, page: Marks["viewport"]): Shot => {
  let x = 0;
  let y = 0;
  let zoom = 0;
  let total = 0;
  for (let step = 0; step <= CAMERA_SAMPLES; step += 1) {
    const offset = step / CAMERA_SAMPLES - 0.5;
    const weight = Math.cos(offset * Math.PI) ** 2;
    const wanted = shotAt(shots, t + offset * CAMERA_DRIFT_S, page);
    x += wanted.x * weight;
    y += wanted.y * weight;
    zoom += Math.log(1 + (wanted.zoom - 1) * CLOSE_UP) * weight;
    total += weight;
  }
  return { at: t, x: x / total, y: y / total, zoom: Math.exp(zoom / total) };
};

/**
 * Where the camera points on the stage (the video at rest), along one
 * axis. Close up, the whole window grows past the edges of the video, so
 * the picture fills it, and stops where an edge of the window would come
 * into view. On the way there from the window at rest, it slides to the
 * middle of the video.
 */
const aim = (
  want: number,
  zoom: number,
  axis: { rest: number; start: number; size: number; frame: number }
): number => {
  const { rest, start, size, frame } = axis;
  const low = start + rest / zoom;
  const high = start + size - (frame - rest) / zoom;
  if (low <= high) {
    return Math.min(Math.max(want, low), high);
  }
  const center = start + size / 2;
  const fills = frame / size;
  const way =
    fills > 1 ? Math.min(Math.max((zoom - 1) / (fills - 1), 0), 1) : 1;
  const shown = center + (frame / 2 - center) * way;
  return center - (shown - rest) / zoom;
};

interface Leg {
  at: number;
  length: number;
  to: { x: number; y: number };
}

/** The pointer's way: into the window with the file, then to each `…:move` mark's target. */
const pointerLegs = (marks: Mark[]): Leg[] => {
  const legs: Leg[] = [];
  const drag = find(marks, "drag");
  const over = find(marks, "over");
  if (drag?.box && over) {
    legs.push({ at: drag.t, length: over.t - drag.t, to: centerOf(drag.box) });
  }
  for (const entry of marks) {
    if (entry.box && entry.id.endsWith(":move")) {
      const length = entry.id.startsWith("aside")
        ? ASIDE_TRAVEL_S
        : POINTER_TRAVEL_S;
      legs.push({ at: entry.t, length, to: centerOf(entry.box) });
    }
  }
  return legs.toSorted((a, b) => a.at - b.at);
};

const pointerAt = (legs: Leg[], t: number): { x: number; y: number } | null => {
  const index = legs.findLastIndex((leg) => leg.at <= t);
  const leg = legs[index];
  if (!leg) {
    return null;
  }
  const from = legs[index - 1]?.to ?? DRAG_FROM;
  const done = progress(t, leg.at, leg.length, GLIDE);
  return {
    x: interpolate(done, [0, 1], [from.x, leg.to.x]),
    y: interpolate(done, [0, 1], [from.y, leg.to.y]),
  };
};

const Pointer = ({
  x,
  y,
  pressed,
}: {
  x: number;
  y: number;
  pressed: number;
}) => (
  <svg
    height={44}
    style={{
      left: x - 6,
      position: "absolute",
      scale: 1 - pressed * 0.12,
      top: y - 4,
      transformOrigin: "6px 4px",
    }}
    viewBox="0 0 24 24"
    width={44}
  >
    <path
      d="M5 3l14 8.5-6.2 1.3 3.6 7-2.6 1.3-3.6-7L5 18.5z"
      fill={COLOR.text}
      stroke={COLOR.raised}
      strokeLinejoin="round"
      strokeWidth="1.5"
    />
  </svg>
);

const Ripple = ({ x, y, done }: { x: number; y: number; done: number }) => (
  <div
    style={{
      border: `3px solid ${COLOR.text}`,
      borderRadius: "50%",
      height: 70,
      left: x - 35,
      opacity: (1 - done) * 0.5,
      position: "absolute",
      scale: 0.3 + done * 0.9,
      top: y - 35,
      width: 70,
    }}
  />
);

const FileCard = ({
  file,
  x,
  y,
  landing,
}: {
  file: DraggedFile;
  x: number;
  y: number;
  landing: number;
}) => (
  <div
    style={{
      alignItems: "center",
      background: COLOR.raised,
      border: `1px solid ${COLOR.line}`,
      borderRadius: 18,
      boxShadow: "0 18px 40px rgba(29, 28, 26, 0.18)",
      display: "flex",
      fontFamily: SANS,
      gap: 18,
      left: x + 26,
      opacity: 1 - landing,
      padding: "18px 26px 18px 20px",
      position: "absolute",
      rotate: `${-3 + landing * 3}deg`,
      scale: 1 - landing * 0.4,
      top: y + 18,
      whiteSpace: "nowrap",
    }}
  >
    <svg height={52} viewBox="0 0 24 24" width={52}>
      <path
        d="M6 2h8l5 5v15H6z"
        fill={COLOR.page}
        stroke={COLOR.text}
        strokeLinejoin="round"
        strokeWidth="1.4"
      />
      <path
        d="M14 2v5h5"
        fill="none"
        stroke={COLOR.text}
        strokeLinejoin="round"
        strokeWidth="1.4"
      />
      <text
        fill={COLOR.text}
        fontFamily={SANS}
        fontSize="4.6"
        fontWeight="700"
        x="7.6"
        y="17.5"
      >
        GED
      </text>
    </svg>
    <div>
      <div style={{ color: COLOR.text, fontSize: 28, fontWeight: 600 }}>
        {file.name}
      </div>
      <div style={{ color: COLOR.muted, fontSize: 22 }}>{file.detail}</div>
    </div>
  </div>
);

const CaptionLine = ({ captions, t }: { captions: Caption[]; t: number }) => {
  const caption = captions.find((entry) => t >= entry.from && t < entry.to);
  if (!caption) {
    return null;
  }
  const shown = Math.min(
    progress(t, caption.from, 0.35),
    1 - progress(t, caption.to - 0.25, 0.25)
  );
  return (
    <div
      style={{
        alignItems: "center",
        display: "flex",
        gap: 22,
        left: 0,
        opacity: shown,
        position: "absolute",
        right: 0,
        top: WINDOW.top + WINDOW.bar + WINDOW.height + 26,
        translate: `0px ${(1 - shown) * 12}px`,
        justifyContent: "center",
      }}
    >
      <div
        style={{
          alignItems: "center",
          background: COLOR.raised,
          border: `1px solid ${COLOR.line}`,
          borderRadius: 999,
          boxShadow: "0 14px 36px rgba(29, 28, 26, 0.16)",
          display: "flex",
          gap: 20,
          padding: "10px 34px 10px 12px",
        }}
      >
        <div
          style={{
            alignItems: "center",
            background: COLOR.text,
            borderRadius: 999,
            color: COLOR.raised,
            display: "flex",
            fontFamily: DISPLAY,
            fontSize: 28,
            fontWeight: 700,
            height: 48,
            justifyContent: "center",
            width: 48,
          }}
        >
          {caption.step}
        </div>
        <div
          style={{
            color: COLOR.text,
            fontFamily: SANS,
            fontSize: 36,
            fontWeight: 500,
            letterSpacing: -0.4,
          }}
        >
          {caption.text}
        </div>
      </div>
    </div>
  );
};

interface ScreenProps {
  recording: string;
  marks: Marks;
  shots: Shot[];
  captions: Caption[];
  address: string;
  file?: DraggedFile;
}

export const Screen = ({
  recording,
  marks,
  shots,
  captions,
  address,
  file,
}: ScreenProps) => {
  const frame = useCurrentFrame();
  const { fps, height, width } = useVideoConfig();
  const t = frame / fps;
  const page = marks.viewport;
  const fit = WINDOW.width / page.width;
  const camera = cameraAt(shots, t, page);
  const left = (width - WINDOW.width) / 2;
  const inside = { x: left, y: WINDOW.top + WINDOW.bar };
  const { zoom } = camera;
  const focus = {
    x: aim(inside.x + camera.x * fit, zoom, {
      frame: width,
      rest: FOCUS.x * width,
      size: WINDOW.width,
      start: left,
    }),
    y: aim(inside.y + camera.y * fit, zoom, {
      frame: height,
      rest: FOCUS.y * height,
      size: WINDOW.bar + WINDOW.height,
      start: WINDOW.top,
    }),
  };
  const rest = { x: FOCUS.x * width, y: FOCUS.y * height };
  /** A point of the page, on the video. */
  const toScreen = (point: { x: number; y: number }) => ({
    x: (inside.x + point.x * fit - focus.x) * zoom + rest.x,
    y: (inside.y + point.y * fit - focus.y) * zoom + rest.y,
  });

  const pointer = pointerAt(pointerLegs(marks.marks), t);
  const clicks = marks.marks.filter(
    (entry) => entry.box && find(marks.marks, `${entry.id}:move`)
  );
  const lastClick = clicks.findLast((entry) => entry.t <= t);
  const pressed = lastClick ? 1 - progress(t, lastClick.t, 0.2) : 0;
  const drop = find(marks.marks, "drop");
  const drag = find(marks.marks, "drag");
  const carrying = file && drag && drop && t >= drag.t && t < drop.t + CLICK_S;

  return (
    <div
      style={{
        background: COLOR.page,
        height: "100%",
        position: "absolute",
        width: "100%",
      }}
    >
      <div
        style={{
          background: COLOR.raised,
          border: `1px solid ${COLOR.line}`,
          borderRadius: 22,
          boxShadow: "0 30px 80px rgba(29, 28, 26, 0.14)",
          left,
          overflow: "hidden",
          position: "absolute",
          scale: String(zoom),
          top: WINDOW.top,
          transformOrigin: `${focus.x - left}px ${focus.y - WINDOW.top}px`,
          translate: `${rest.x - focus.x}px ${rest.y - focus.y}px`,
          width: WINDOW.width,
        }}
      >
        <div
          style={{
            alignItems: "center",
            borderBottom: `1px solid ${COLOR.line}`,
            display: "flex",
            gap: 10,
            height: WINDOW.bar,
            padding: "0 18px",
          }}
        >
          {["#e4e2dc", "#e4e2dc", "#e4e2dc"].map((color, index) => (
            // oxlint-disable-next-line react/no-array-index-key -- three identical dots that never move
            <div
              key={index}
              style={{
                background: color,
                borderRadius: 7,
                height: 14,
                width: 14,
              }}
            />
          ))}
          <div
            style={{
              background: COLOR.page,
              borderRadius: 9,
              color: COLOR.muted,
              fontFamily: SANS,
              fontSize: 20,
              marginLeft: 24,
              padding: "4px 18px",
            }}
          >
            {address}
          </div>
        </div>
        <div
          style={{
            height: WINDOW.height,
            overflow: "hidden",
            position: "relative",
          }}
        >
          <Video
            muted
            src={staticFile(recording)}
            style={{ height: WINDOW.height, width: WINDOW.width }}
          />
        </div>
      </div>
      {lastClick?.box && t - lastClick.t < CLICK_S ? (
        <Ripple
          {...toScreen(centerOf(lastClick.box))}
          done={progress(t, lastClick.t, CLICK_S)}
        />
      ) : null}
      {carrying && pointer ? (
        <FileCard
          file={file}
          landing={progress(t, drop.t, CLICK_S)}
          {...toScreen(pointer)}
        />
      ) : null}
      {pointer ? <Pointer pressed={pressed} {...toScreen(pointer)} /> : null}
      <CaptionLine captions={captions} t={t} />
    </div>
  );
};
