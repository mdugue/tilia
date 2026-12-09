// The opening shot: while the title opens the topic, the camera glides low
// over the app's own drawing (a tree, a fan chart, a kinship path), seen
// from very close with a steep perspective, in the dark. It is the one
// moment of mood in an otherwise calm video; the rules for it are in the
// `tutorial-videos` skill. The picture is taken by `bun run opener`.
import {
  AbsoluteFill,
  Easing,
  Img,
  interpolate,
  staticFile,
  useCurrentFrame,
  useVideoConfig,
} from "remotion";

import { DISPLAY, SANS, withAlpha } from "./brand";
import type { Tone } from "./brand";
import { Logo } from "./logo";
import { rise } from "./motion";

/** A point of the picture, in CSS pixels of the page it was taken from. */
export interface Spot {
  x: number;
  y: number;
}

/** Where the camera glides over the picture. */
export interface Flight {
  from: Spot;
  to: Spot;
  /** Which way is up on the plane, in degrees; the travel looks best across it. */
  turn: number;
}

/** The picture is taken at three times its CSS size (`scripts/opener.ts`). */
const PICTURE_SCALE = 3;
/** One CSS pixel of the page becomes this many pixels of the video, at the focus. */
const MAGNIFY = 3;
/** The plane leans back this far: a camera low over a table. */
const TILT_DEG = 66;
/** A short distance to the eye gives the steep, converging lines. */
const PERSPECTIVE_PX = 760;
/** Where on the screen the focus lies: a little above the middle. */
const FOCUS = { x: 0.5, y: 0.47 };
/** The camera comes a little closer during the glide. */
const PUSH_PX = 140;
/**
 * Out of focus is a copy of the picture made smaller and blurred once
 * (`scripts/opener.ts`): drawn on the same plane it blurs more the nearer
 * it comes, as a lens would, and costs nothing per frame, where a CSS blur
 * over the moving plane made every frame take seconds.
 */
export const BLURRED_SCALE = 4;
const LIGHT = "rgba(255, 214, 160, 0.20)";
const TITLE = "#f3f1ec";
const SUBLINE = "rgba(243, 241, 236, 0.72)";
/** The title rises after the picture has been seen alone for a moment. */
const TITLE_AFTER_S = 0.7;

/** The drawing on its plane, placed so that `spot` lies on the focus. */
const Plane = ({
  picture,
  smaller,
  spot,
  flight,
  push,
}: {
  picture: string;
  /** How much smaller the picture is than as taken. */
  smaller: number;
  spot: Spot;
  flight: Flight;
  push: number;
}) => (
  <div
    style={{
      left: `${FOCUS.x * 100}%`,
      position: "absolute",
      top: `${FOCUS.y * 100}%`,
      transform: `translateZ(${push}px) rotateX(${TILT_DEG}deg) rotateZ(${flight.turn}deg) translate(${-spot.x * MAGNIFY}px, ${-spot.y * MAGNIFY}px) scale(${(MAGNIFY / PICTURE_SCALE) * smaller})`,
      transformOrigin: "0 0",
    }}
  >
    <Img src={staticFile(picture)} style={{ display: "block" }} />
  </div>
);

/** `openers/x.en.jpg` → `openers/x.en.blur.jpg` */
export const blurredOf = (picture: string): string =>
  picture.replace(/\.jpg$/u, ".blur.jpg");

interface OpenerProps {
  picture: string;
  flight: Flight;
  /** Seconds the shot lasts; the glide spans all of it. */
  seconds: number;
  title?: string;
  subline?: string;
  /** Drawn over the shot in place of title and subline. */
  children?: React.ReactNode;
  /** The colour of the dark around the drawing; near black without one. */
  tone?: Tone;
}

const NIGHT: Tone = { deep: "#0a0a09", high: "#1a1a18", mid: "#0f0f0e" };

export const Opener = ({
  picture,
  flight,
  seconds,
  title,
  subline,
  children,
  tone = NIGHT,
}: OpenerProps) => {
  const frame = useCurrentFrame();
  const { fps } = useVideoConfig();
  // Steady speed once under way, never a stop: it eases out of rest over
  // the first third and is still moving when the scene fades.
  const travel = interpolate(frame, [0, seconds * fps], [0, 1], {
    easing: Easing.bezier(0.33, 0, 0.67, 0.67),
  });
  const spot = {
    x: flight.from.x + (flight.to.x - flight.from.x) * travel,
    y: flight.from.y + (flight.to.y - flight.from.y) * travel,
  };
  const push = PUSH_PX * travel;
  const shown = interpolate(frame, [0, 0.5 * fps], [0, 1], {
    extrapolateRight: "clamp",
  });
  const scene = (file: string, smaller: number) => (
    <AbsoluteFill
      style={{
        perspective: PERSPECTIVE_PX,
        perspectiveOrigin: `${FOCUS.x * 100}% ${FOCUS.y * 100 - 30}%`,
      }}
    >
      <Plane
        flight={flight}
        picture={file}
        push={push}
        smaller={smaller}
        spot={spot}
      />
    </AbsoluteFill>
  );
  const band = `${FOCUS.y * 100}%`;
  return (
    <AbsoluteFill
      style={{
        background: `radial-gradient(ellipse 90% 80% at 50% 45%, ${tone.mid}, ${tone.deep})`,
        overflow: "hidden",
      }}
    >
      <AbsoluteFill style={{ opacity: shown }}>
        {/* Out of focus everywhere, */}
        {scene(blurredOf(picture), BLURRED_SCALE)}
        {/* sharp only in a band through the focus. */}
        <AbsoluteFill
          style={{
            maskImage: `linear-gradient(to bottom, transparent calc(${band} - 22%), black calc(${band} - 8%), black calc(${band} + 6%), transparent calc(${band} + 20%))`,
          }}
        >
          {scene(picture, 1)}
        </AbsoluteFill>
      </AbsoluteFill>
      {/*
        The picture is the app in its dark look: lifting its darkest parts
        to the topic's colour makes the app's ground that colour, while the
        cards and the writing, lighter than it, stay as they are.
      */}
      <AbsoluteFill
        style={{
          background: tone.mid,
          mixBlendMode: "lighten",
          opacity: shown,
        }}
      />
      {/* Haze in the distance, a warm pool of light on the focus, dark edges. */}
      <AbsoluteFill
        style={{
          background: `linear-gradient(to bottom, ${tone.mid} 0%, transparent 38%)`,
        }}
      />
      <AbsoluteFill
        style={{
          background: `radial-gradient(ellipse 45% 32% at ${FOCUS.x * 100}% ${FOCUS.y * 100}%, ${LIGHT}, transparent 70%)`,
          mixBlendMode: "screen",
        }}
      />
      <AbsoluteFill
        style={{
          background: `radial-gradient(ellipse 80% 75% at 50% 45%, transparent 45%, ${withAlpha(tone.deep, 0.85)} 100%)`,
        }}
      />
      {children ?? (
        <AbsoluteFill
          style={{
            alignItems: "center",
            background: `linear-gradient(to top, ${withAlpha(tone.deep, 0.85)} 0%, ${withAlpha(tone.deep, 0.55)} 22%, transparent 42%)`,
            justifyContent: "flex-end",
            paddingBottom: 110,
          }}
        >
          <div
            style={{
              ...rise(frame, TITLE_AFTER_S * fps, 0.7 * fps),
              alignItems: "center",
              display: "flex",
              gap: 30,
            }}
          >
            <Logo size={92} tone="light" />
            <div
              style={{
                color: TITLE,
                fontFamily: DISPLAY,
                fontSize: 112,
                fontWeight: 700,
                letterSpacing: -2.6,
              }}
            >
              {title}
            </div>
          </div>
          <div
            style={{
              ...rise(frame, (TITLE_AFTER_S + 0.3) * fps, 0.7 * fps),
              color: SUBLINE,
              fontFamily: SANS,
              fontSize: 48,
              marginTop: 14,
            }}
          >
            {subline}
          </div>
        </AbsoluteFill>
      )}
    </AbsoluteFill>
  );
};
