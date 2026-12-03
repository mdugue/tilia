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
const CAMERA_MOVE_S = 0.9;
const POINTER_TRAVEL_S = 0.7;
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

/** The camera at time `t`: the last shot, gliding there from the one before. */
const cameraAt = (shots: Shot[], t: number, page: Marks["viewport"]): Shot => {
  const index = shots.findLastIndex((shot) => shot.at <= t);
  const current = shots[Math.max(index, 0)];
  const before = shots[Math.max(index - 1, 0)];
  if (!current || !before) {
    return { at: 0, x: page.width / 2, y: page.height / 2, zoom: 1 };
  }
  const done = index <= 0 ? 1 : progress(t, current.at, CAMERA_MOVE_S, GLIDE);
  const zoom = interpolate(done, [0, 1], [before.zoom, current.zoom]);
  // Never show past the edge of the page.
  const clamp = (value: number, size: number): number =>
    Math.min(Math.max(value, size / 2 / zoom), size - size / 2 / zoom);
  return {
    at: t,
    x: clamp(interpolate(done, [0, 1], [before.x, current.x]), page.width),
    y: clamp(interpolate(done, [0, 1], [before.y, current.y]), page.height),
    zoom,
  };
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
        top: WINDOW.top + WINDOW.bar + WINDOW.height + 34,
        translate: `0px ${(1 - shown) * 12}px`,
        justifyContent: "center",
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
          fontSize: 30,
          fontWeight: 700,
          height: 50,
          justifyContent: "center",
          width: 50,
        }}
      >
        {caption.step}
      </div>
      <div
        style={{
          color: COLOR.text,
          fontFamily: SANS,
          fontSize: 40,
          fontWeight: 500,
          letterSpacing: -0.4,
        }}
      >
        {caption.text}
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
  const { fps, width } = useVideoConfig();
  const t = frame / fps;
  const page = marks.viewport;
  const fit = WINDOW.width / page.width;
  const camera = cameraAt(shots, t, page);
  const scale = fit * camera.zoom;
  const toWindow = (point: { x: number; y: number }) => ({
    x: (point.x - camera.x) * scale + WINDOW.width / 2,
    y: (point.y - camera.y) * scale + WINDOW.height / 2,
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
          left: (width - WINDOW.width) / 2,
          overflow: "hidden",
          position: "absolute",
          top: WINDOW.top,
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
          <div
            style={{
              height: page.height,
              left: 0,
              position: "absolute",
              scale: String(scale),
              top: 0,
              transformOrigin: "0 0",
              translate: `${WINDOW.width / 2 - camera.x * scale}px ${WINDOW.height / 2 - camera.y * scale}px`,
              width: page.width,
            }}
          >
            <Video
              muted
              src={staticFile(recording)}
              style={{ height: page.height, width: page.width }}
            />
          </div>
          {lastClick?.box && t - lastClick.t < CLICK_S ? (
            <Ripple
              {...toWindow(centerOf(lastClick.box))}
              done={progress(t, lastClick.t, CLICK_S)}
            />
          ) : null}
          {carrying && pointer ? (
            <FileCard
              file={file}
              landing={progress(t, drop.t, CLICK_S)}
              {...toWindow(pointer)}
            />
          ) : null}
          {pointer ? (
            <Pointer pressed={pressed} {...toWindow(pointer)} />
          ) : null}
        </div>
      </div>
      <CaptionLine captions={captions} t={t} />
    </div>
  );
};
