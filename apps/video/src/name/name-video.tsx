// The video about the name, across (16:9) and upright (9:16). One set of
// scenes for both: sizes go by the shorter side, so a scene keeps its look
// and only the room around it changes. Times are seconds of the whole
// video (`index.ts`); each scene starts on its bar, with a hard cut.
import {
  AbsoluteFill,
  interpolate,
  Sequence,
  useCurrentFrame,
  useVideoConfig,
} from "remotion";

import { COLOR, DISPLAY, SANS } from "../parts/brand";
import { progress, rise } from "../parts/motion";
import { Opener } from "../parts/opener";
import type { Flight } from "../parts/opener";
import { Closing } from "../parts/scenes";
import { Sound } from "../parts/sound";
import { FPS } from "../parts/timing";
import {
  NAME_LENGTH,
  NAME_LINES,
  NAME_MUSIC_FROM,
  NAME_TRACK,
  SCENES,
  sayAt,
} from "./index";

const CREAM = "#f3f1ec";
const CREAM_MUTED = "rgba(243, 241, 236, 0.72)";
/** A wrong reading is struck through in red, as a teacher would. */
const STRIKE = "#e0644b";
const QUIET_INK = "#c9c6bf";

/** Pixels per unit of a frame 1080 px on its shorter side. */
const useUnit = (): { u: number; upright: boolean } => {
  const { width, height } = useVideoConfig();
  return { u: Math.min(width, height) / 1080, upright: height > width };
};

/** Seconds of the whole video, from the frame of a scene that starts at `from`. */
const useTime = (from: number): number => {
  const frame = useCurrentFrame();
  const { fps } = useVideoConfig();
  return from + frame / fps;
};

/** 0 → 1 from `at` (seconds of the video) over `length` seconds. */
const useSince = (from: number) => {
  const frame = useCurrentFrame();
  const { fps } = useVideoConfig();
  return (at: number, length = 0.45): number =>
    progress(frame, (at - from) * fps, length * fps);
};

const Paper = ({ children }: { children: React.ReactNode }) => (
  <AbsoluteFill
    style={{
      alignItems: "center",
      background: COLOR.page,
      justifyContent: "center",
    }}
  >
    {children}
  </AbsoluteFill>
);

// ---- 1. In the dark: the voice tries the name ------------------------------

/** What the voice said, written as it sounded, and when it is shown. */
const TRIES = [
  { at: sayAt("welcome") + 0.55, tag: "YOUR-ahn?" },
  { at: sayAt("try1") + 0.45, tag: "Yer-ahn?" },
  { at: sayAt("try2"), tag: "Oo-rain?" },
  { at: sayAt("try3") + 0.1, tag: "You… ran?" },
] as const;

const Tries = () => {
  const { u, upright } = useUnit();
  const since = useSince(SCENES.dark);
  const frame = useCurrentFrame();
  const { fps } = useVideoConfig();
  return (
    <AbsoluteFill
      style={{
        alignItems: "center",
        background:
          "linear-gradient(to top, rgba(10, 10, 9, 0.9) 0%, rgba(10, 10, 9, 0.6) 35%, rgba(10, 10, 9, 0.15) 65%)",
        justifyContent: "flex-end",
        paddingBottom: upright ? 620 * u : 150 * u,
      }}
    >
      <div
        style={{
          ...rise(frame, 0.3 * fps, 0.7 * fps),
          color: CREAM,
          fontFamily: DISPLAY,
          fontSize: 190 * u,
          fontWeight: 700,
          letterSpacing: "-0.03em",
          lineHeight: 1,
        }}
      >
        Urahn
      </div>
      <div
        style={{
          display: "flex",
          flexWrap: "wrap",
          gap: `${18 * u}px ${44 * u}px`,
          justifyContent: "center",
          marginTop: 46 * u,
          maxWidth: upright ? 860 * u : 1600 * u,
        }}
      >
        {TRIES.map((attempt, index) => {
          const next = TRIES[index + 1]?.at ?? sayAt("apart");
          const shown = since(attempt.at, 0.35);
          const struck = since(next - 0.05, 0.3);
          return (
            <div
              key={attempt.tag}
              style={{
                color: CREAM_MUTED,
                fontFamily: SANS,
                fontSize: 60 * u,
                fontWeight: 500,
                opacity: shown * (1 - struck * 0.45),
                position: "relative",
                translate: `0px ${(1 - shown) * 18 * u}px`,
              }}
            >
              {attempt.tag}
              <div
                style={{
                  background: STRIKE,
                  borderRadius: 4 * u,
                  height: 6 * u,
                  left: -6 * u,
                  position: "absolute",
                  rotate: "-4deg",
                  top: "52%",
                  width: `calc(${struck * 100}% + ${12 * u * struck}px)`,
                }}
              />
            </div>
          );
        })}
      </div>
    </AbsoluteFill>
  );
};

// ---- 2. On paper: Ur + ahn -------------------------------------------------

const Part = ({
  word,
  label,
  ink,
  shown,
}: {
  word: string;
  label: string;
  /** 1 in full ink, 0 stepped back. */
  ink: number;
  /** How far its label has risen in. */
  shown: number;
}) => {
  const { u } = useUnit();
  return (
    <div style={{ position: "relative" }}>
      <div
        style={{
          color: ink > 0.5 ? COLOR.text : QUIET_INK,
          fontFamily: DISPLAY,
          fontSize: 260 * u,
          fontWeight: 700,
          letterSpacing: "-0.03em",
          lineHeight: 1,
        }}
      >
        {word}
      </div>
      <div
        style={{
          color: COLOR.muted,
          fontFamily: SANS,
          fontSize: 46 * u,
          left: "50%",
          lineHeight: 1.25,
          opacity: shown,
          position: "absolute",
          textAlign: "center",
          top: `calc(100% + ${(30 + (1 - shown) * 20) * u}px)`,
          translate: "-50% 0",
          width: 460 * u,
        }}
      >
        {label}
      </div>
    </div>
  );
};

const Split = () => {
  const { u } = useUnit();
  const since = useSince(SCENES.split);
  const t = useTime(SCENES.split);
  const apart = since(SCENES.split + 0.2, 0.6);
  const onAhn = t >= sayAt("ahn") && t < sayAt("ur");
  const onUr = t >= sayAt("ur");
  return (
    <Paper>
      <div
        style={{
          alignItems: "baseline",
          display: "flex",
          gap: apart * 100 * u,
          translate: `0px ${-60 * u}px`,
        }}
      >
        <Part
          ink={onAhn ? 0 : 1}
          label="one generation further back"
          shown={since(sayAt("ur") + 0.35)}
          word="Ur"
        />
        <Part
          ink={onUr && t < sayAt("ur") + 1.6 ? 0 : 1}
          label="ancestor"
          shown={since(sayAt("ahn") + 0.2)}
          word="ahn"
        />
      </div>
    </Paper>
  );
};

// ---- 3. Every "ur" a ring --------------------------------------------------

/**
 * The mark (`parts/logo.tsx`) carried on: the core, a ring of radius 4 one
 * unit higher, a ring of radius 7 two units higher, and so on, each ring
 * three units wider and two higher than the one inside it.
 */
const ringRadius = (n: number): number => 1 + 3 * n;
const ringCentre = (n: number): number => 12 - 2 * n;
const RING_COUNT = 12;
/** The logo's own tones, then lighter outwards. */
const ringColor = (n: number): string => {
  if (n === 1) {
    return "#61605f";
  }
  if (n === 2) {
    return "#a5a4a3";
  }
  const light = interpolate(n, [3, RING_COUNT], [178, 222]);
  const shade = Math.round(light);
  return `rgb(${shade}, ${shade - 2}, ${shade - 7})`;
};

/** When ring `n` appears: two as the logo is named, ten more in a run. */
const ringAt = (n: number): number => {
  if (n === 1) {
    return sayAt("rings") + 0.1;
  }
  if (n === 2) {
    return sayAt("rings") + 0.7;
  }
  return sayAt("more") + (n - 3) * 0.16;
};

const wordFor = (rings: number): string => {
  if (rings === 0) {
    return "Ahn";
  }
  if (rings <= 4) {
    return `Ur-${"ur-".repeat(rings - 1)}ahn`;
  }
  return "Ur-ur-ur-ur-…-ahn";
};

const Rings = () => {
  const { u, upright } = useUnit();
  const since = useSince(SCENES.rings);
  const t = useTime(SCENES.rings);
  const grown = Array.from({ length: RING_COUNT }, (_, index) =>
    since(ringAt(index + 1), 0.4)
  );
  // The camera backs off as the rings grow: it follows how many are there.
  const count = Math.max(
    2,
    grown.reduce((sum, value) => sum + value, 0)
  );
  const half = Math.max(10, (ringRadius(count) + 1) * 1.08);
  const centre = Math.min(8, ringCentre(count));
  const appeared = grown.filter((value) => value > 0.5).length;
  const first = since(sayAt("first") + 0.4, 0.6);
  const size = (upright ? 760 : 640) * u;
  return (
    <Paper>
      <div
        style={{
          alignItems: "center",
          display: "flex",
          flexDirection: "column",
          gap: 30 * u,
          // Upright, the caption sits lower in the middle; the rings keep clear of it.
          translate: `0px ${upright ? -170 * u : 0}px`,
        }}
      >
        <div
          style={{
            color: COLOR.text,
            fontFamily: DISPLAY,
            fontSize: (appeared > 4 ? 96 : 120) * u,
            fontWeight: 700,
            height: 130 * u,
            letterSpacing: "-0.03em",
            whiteSpace: "nowrap",
          }}
        >
          {wordFor(appeared)}
        </div>
        <svg
          height={size}
          viewBox={`${8 - half} ${centre - half} ${half * 2} ${half * 2}`}
          width={size}
        >
          {grown
            .map((value, index) => ({ n: index + 1, value }))
            .toReversed()
            .map(({ n, value }) => (
              <circle
                cx="8"
                cy={ringCentre(n)}
                fill="none"
                key={n}
                opacity={value}
                r={ringRadius(n) * (0.85 + 0.15 * value)}
                stroke={
                  n === RING_COUNT && first > 0 ? COLOR.text : ringColor(n)
                }
                strokeWidth="2"
              />
            ))}
          <circle cx="8" cy="12" fill={COLOR.text} r="2" />
        </svg>
        <div
          style={{
            color: COLOR.muted,
            fontFamily: SANS,
            fontSize: 44 * u,
            height: 60 * u,
            opacity:
              since(sayAt("logo") + 0.2) * (1 - since(sayAt("more") - 0.1)),
          }}
        >
          {t >= sayAt("logo") ? "↑ yes, our logo" : ""}
        </div>
      </div>
    </Paper>
  );
};

// ---- 4. How it is said -------------------------------------------------------

const Say = () => {
  const { u } = useUnit();
  const since = useSince(SCENES.say);
  const t = useTime(SCENES.say);
  const heard = since(sayAt("manuel"), 0.4);
  const right = since(sayAt("got") + 0.6, 0.35);
  return (
    <Paper>
      <div
        style={{
          alignItems: "center",
          display: "flex",
          flexDirection: "column",
          translate: `0px ${-70 * u}px`,
        }}
      >
        <div
          style={{
            color: COLOR.text,
            fontFamily: DISPLAY,
            fontSize: 220 * u,
            fontWeight: 700,
            letterSpacing: "-0.03em",
            lineHeight: 1,
          }}
        >
          Urahn
        </div>
        <div
          style={{
            color: COLOR.muted,
            fontFamily: SANS,
            fontSize: 46 * u,
            marginTop: 26 * u,
            opacity: since(SCENES.say + 0.3),
          }}
        >
          the very first ancestor of a family
        </div>
        <div
          style={{
            alignItems: "center",
            display: "flex",
            gap: 24 * u,
            marginTop: 64 * u,
            opacity: heard,
            scale: `${0.94 + 0.06 * heard}`,
          }}
        >
          <div
            style={{
              background: COLOR.text,
              borderRadius: 999,
              color: COLOR.raised,
              fontFamily: SANS,
              fontSize: 64 * u,
              fontWeight: 650,
              padding: `${14 * u}px ${44 * u}px`,
            }}
          >
            say “OO-rahn”
          </div>
          <div
            style={{
              color: COLOR.text,
              fontFamily: SANS,
              fontSize: 64 * u,
              fontWeight: 700,
              opacity: right,
              width: 60 * u,
            }}
          >
            {t >= sayAt("got") ? "✓" : ""}
          </div>
        </div>
      </div>
    </Paper>
  );
};

// ---- Captions, for everyone who watches without sound ----------------------

/** The tries are on screen already; the person speaking is named. */
const UNCAPTIONED = new Set(["welcome", "try1", "try2", "try3"]);

const Caption = () => {
  const { u, upright } = useUnit();
  const t = useTime(0);
  const line = NAME_LINES.find(
    (entry) =>
      !UNCAPTIONED.has(entry.id) &&
      t >= entry.at &&
      t < entry.until &&
      t < SCENES.end
  );
  if (!line) {
    return null;
  }
  const text = line.recorded ? `Manuel: “${line.text}”` : line.text;
  return (
    <AbsoluteFill
      style={{
        alignItems: "center",
        justifyContent: "flex-end",
        paddingBottom: upright ? 520 * u : 70 * u,
      }}
    >
      <div
        style={{
          background: COLOR.raised,
          border: `1px solid ${COLOR.line}`,
          borderRadius: 999,
          boxShadow: "0 8px 30px rgba(29, 28, 26, 0.12)",
          color: COLOR.text,
          fontFamily: SANS,
          fontSize: 44 * u,
          fontWeight: 500,
          maxWidth: upright ? 940 * u : 1500 * u,
          padding: `${16 * u}px ${36 * u}px`,
          textAlign: "center",
        }}
      >
        {text}
      </div>
    </AbsoluteFill>
  );
};

// ---- The whole video -------------------------------------------------------

/** Taken by `bun run opener`. */
export const NAME_PICTURE = "openers/tree.en.jpg";
/** From Sabine Wolf up her line into the past. */
const NAME_FLIGHT: Flight = {
  from: { x: 1080, y: 1240 },
  to: { x: 1040, y: 900 },
  turn: -10,
};

export const NameVideo = () => {
  const { fps } = useVideoConfig();
  const at = (seconds: number): number => Math.round(seconds * fps);
  const scene = (
    from: number,
    to: number,
    name: string,
    content: React.ReactNode
  ) => (
    <Sequence durationInFrames={at(to) - at(from)} from={at(from)} name={name}>
      {content}
    </Sequence>
  );
  return (
    <AbsoluteFill style={{ background: COLOR.page }}>
      {scene(
        SCENES.dark,
        SCENES.split,
        "Dark",
        <Opener
          flight={NAME_FLIGHT}
          picture={NAME_PICTURE}
          seconds={SCENES.split}
        >
          <Tries />
        </Opener>
      )}
      {scene(SCENES.split, SCENES.rings, "Ur + ahn", <Split />)}
      {scene(SCENES.rings, SCENES.say, "Rings", <Rings />)}
      {scene(SCENES.say, SCENES.end, "Say", <Say />)}
      {scene(
        SCENES.end,
        NAME_LENGTH,
        "Logo",
        <Closing
          beat={NAME_TRACK.beat}
          claim="Family history that stays with you."
        />
      )}
      <Caption />
      <Sound
        length={NAME_LENGTH}
        lines={NAME_LINES}
        music={NAME_TRACK.file}
        musicFrom={NAME_MUSIC_FROM}
        voice="voice/name/en"
      />
    </AbsoluteFill>
  );
};

export const NAME_FRAMES = Math.round(NAME_LENGTH * FPS);
