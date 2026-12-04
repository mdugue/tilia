// "Open a GEDCOM file, free and without signing up", in each language of
// `copy.ts`. What is said and when lives in `script.ts`; the app part comes
// from `bun run record` (marks.<lang>.json and
// public/recordings/open-gedcom.<lang>.mp4).
import { linearTiming, TransitionSeries } from "@remotion/transitions";
import { fade } from "@remotion/transitions/fade";
import {
  AbsoluteFill,
  Interactive,
  useCurrentFrame,
  useVideoConfig,
} from "remotion";

import { COLOR, DISPLAY, SANS } from "../parts/brand";
import type { Lang } from "../parts/lang";
import { Logo } from "../parts/logo";
import { progress, rise } from "../parts/motion";
import { Screen } from "../parts/screen";
import { Sound } from "../parts/sound";
import type { Copy } from "./copy";
import { MUSIC } from "./music";
import { CLAIM_BEAT, ID, script } from "./script";

interface CopyProps {
  copy: Copy;
}

const Title = ({ copy }: CopyProps) => {
  const frame = useCurrentFrame();
  const { fps } = useVideoConfig();
  return (
    <AbsoluteFill
      style={{
        alignItems: "center",
        background: COLOR.page,
        justifyContent: "center",
      }}
    >
      <div style={{ ...rise(frame, 0, 0.6 * fps), marginBottom: 48 }}>
        <Logo size={110} />
      </div>
      <Interactive.Div
        name="Headline"
        style={{
          ...rise(frame, 0.15 * fps, 0.7 * fps),
          color: COLOR.text,
          fontFamily: DISPLAY,
          fontSize: 132,
          fontWeight: 700,
          letterSpacing: -3,
        }}
      >
        {copy.title}
      </Interactive.Div>
      <Interactive.Div
        name="Subline"
        style={{
          ...rise(frame, 0.45 * fps, 0.7 * fps),
          color: COLOR.muted,
          fontFamily: SANS,
          fontSize: 54,
          marginTop: 18,
        }}
      >
        {copy.subline}
      </Interactive.Div>
    </AbsoluteFill>
  );
};

const Question = ({ copy }: CopyProps) => {
  const frame = useCurrentFrame();
  const { fps } = useVideoConfig();
  return (
    <AbsoluteFill
      style={{
        alignItems: "center",
        background: COLOR.page,
        justifyContent: "center",
      }}
    >
      <Interactive.Div
        name="Question"
        style={{
          ...rise(frame, 0, 0.7 * fps),
          color: COLOR.text,
          fontFamily: DISPLAY,
          fontSize: 92,
          fontWeight: 700,
          letterSpacing: -2,
          textAlign: "center",
        }}
      >
        {copy.question[0]}
        <br />
        {copy.question[1]}
      </Interactive.Div>
      <div
        style={{
          ...rise(frame, 0.6 * fps, 0.7 * fps),
          color: COLOR.muted,
          fontFamily: SANS,
          fontSize: 40,
          marginTop: 56,
        }}
      >
        {copy.sourcesLead}
      </div>
      <div style={{ display: "flex", gap: 18, marginTop: 30 }}>
        {copy.sources.map((name, index) => (
          <div
            key={name}
            style={{
              ...rise(frame, (1 + index * 0.18) * fps, 0.6 * fps),
              background: COLOR.raised,
              border: `1px solid ${COLOR.line}`,
              borderRadius: 999,
              color: COLOR.text,
              fontFamily: SANS,
              fontSize: 36,
              fontWeight: 500,
              padding: "14px 32px",
            }}
          >
            {name}
          </div>
        ))}
      </div>
    </AbsoluteFill>
  );
};

/** Each gain checks off on a beat, three beats apart. */
const GAIN_BEATS = { every: 3, first: 1 };

const Gains = ({ copy, fadeIn }: CopyProps & { fadeIn: number }) => {
  const frame = useCurrentFrame();
  const { fps } = useVideoConfig();
  return (
    <AbsoluteFill
      style={{
        alignItems: "center",
        background: COLOR.page,
        justifyContent: "center",
      }}
    >
      <div style={{ display: "flex", flexDirection: "column", gap: 40 }}>
        {copy.gains.map((text, index) => {
          const beat = GAIN_BEATS.first + index * GAIN_BEATS.every;
          const shown = progress(
            frame,
            (fadeIn + beat * MUSIC.beat) * fps,
            0.5 * fps
          );
          return (
            <div
              key={text}
              style={{
                alignItems: "center",
                display: "flex",
                gap: 34,
                opacity: shown,
                translate: `${(1 - shown) * -30}px 0px`,
              }}
            >
              <svg height={64} viewBox="0 0 24 24" width={64}>
                <circle cx="12" cy="12" fill={COLOR.text} r="11" />
                <path
                  d="M7 12.5l3.2 3.2L17 9"
                  fill="none"
                  stroke={COLOR.raised}
                  strokeDasharray="16"
                  strokeDashoffset={16 * (1 - shown)}
                  strokeLinecap="round"
                  strokeLinejoin="round"
                  strokeWidth="2.2"
                />
              </svg>
              <div
                style={{
                  color: COLOR.text,
                  fontFamily: DISPLAY,
                  fontSize: 72,
                  fontWeight: 600,
                  letterSpacing: -1.4,
                }}
              >
                {text}
              </div>
            </div>
          );
        })}
      </div>
    </AbsoluteFill>
  );
};

const Closing = ({ copy }: CopyProps) => {
  const frame = useCurrentFrame();
  const { fps } = useVideoConfig();
  return (
    <AbsoluteFill
      style={{
        alignItems: "center",
        background: COLOR.page,
        justifyContent: "center",
      }}
    >
      {/* The logo comes in on the crash, so it is there at once. */}
      <div
        style={{
          ...rise(frame, 0, 0.25 * fps),
          alignItems: "center",
          display: "flex",
          gap: 36,
        }}
      >
        <Logo size={120} />
        <div
          style={{
            color: COLOR.text,
            fontFamily: DISPLAY,
            fontSize: 150,
            fontWeight: 700,
            letterSpacing: -4,
          }}
        >
          Urahn
        </div>
      </div>
      <Interactive.Div
        name="Claim"
        style={{
          // The claim shows as it is said, the address once it is said.
          ...rise(frame, CLAIM_BEAT * MUSIC.beat * fps, 0.6 * fps),
          color: COLOR.muted,
          fontFamily: SANS,
          fontSize: 50,
          marginTop: 26,
        }}
      >
        {copy.claim}
      </Interactive.Div>
      <Interactive.Div
        name="Address"
        style={{
          ...rise(frame, (CLAIM_BEAT + 6) * MUSIC.beat * fps, 0.6 * fps),
          background: COLOR.text,
          borderRadius: 999,
          color: COLOR.raised,
          fontFamily: SANS,
          fontSize: 48,
          fontWeight: 600,
          marginTop: 60,
          padding: "20px 52px",
        }}
      >
        urahn.app
      </Interactive.Div>
    </AbsoluteFill>
  );
};

export const OpenGedcom = ({ lang }: { lang: Lang }) => {
  const { fps } = useVideoConfig();
  const { at, copy, length, lines, marks, musicFrom, scene } = script(lang);
  const frames = (seconds: number): number => Math.round(seconds * fps);
  const span = (name: Parameters<typeof scene>[0]): number =>
    frames(scene(name).to) - frames(scene(name).from);
  const fadeInto = (name: Parameters<typeof scene>[0]) =>
    linearTiming({ durationInFrames: frames(scene(name).fade) });
  const { captions } = copy;
  return (
    <>
      <TransitionSeries name="Scenes">
        <TransitionSeries.Sequence
          durationInFrames={span("title")}
          name="Title"
        >
          <Title copy={copy} />
        </TransitionSeries.Sequence>
        <TransitionSeries.Transition
          presentation={fade()}
          timing={fadeInto("question")}
        />
        <TransitionSeries.Sequence
          durationInFrames={span("question")}
          name="Question"
        >
          <Question copy={copy} />
        </TransitionSeries.Sequence>
        <TransitionSeries.Transition
          presentation={fade()}
          timing={fadeInto("app")}
        />
        <TransitionSeries.Sequence durationInFrames={span("app")} name="App">
          <Screen
            address="app.urahn.app"
            captions={[
              { from: 0, step: 1, text: captions.open, to: at("drag") },
              {
                from: at("drag"),
                step: 2,
                text: captions.drag,
                to: at("summary"),
              },
              {
                from: at("summary"),
                step: 3,
                text: captions.summary,
                to: at("close"),
              },
              {
                from: at("close"),
                step: 4,
                text: captions.done,
                to: at("tree"),
              },
              {
                from: at("tree"),
                step: 5,
                text: captions.tree,
                to: span("app") / fps,
              },
            ]}
            file={copy.file}
            marks={marks}
            recording={`recordings/${ID}.${lang}.mp4`}
            shots={[
              { at: 0, x: 640, y: 360, zoom: 1 },
              { at: at("drag") - 0.2, x: 640, y: 560, zoom: 1.45 },
              { at: at("summary") - 0.3, x: 640, y: 360, zoom: 1.4 },
              { at: at("close") + 0.2, x: 640, y: 360, zoom: 1 },
              { at: at("to-tree:move"), x: 900, y: 360, zoom: 1.35 },
              { at: at("to-tree"), x: 640, y: 360, zoom: 1 },
              // Only the tree, without the columns beside it.
              { at: at("branch:move"), x: 596, y: 260, zoom: 1.75 },
              { at: at("opened") + 0.6, x: 596, y: 330, zoom: 1.75 },
            ]}
          />
        </TransitionSeries.Sequence>
        <TransitionSeries.Transition
          presentation={fade()}
          timing={fadeInto("gains")}
        />
        <TransitionSeries.Sequence
          durationInFrames={span("gains")}
          name="Gains"
        >
          <Gains copy={copy} fadeIn={scene("gains").fade} />
        </TransitionSeries.Sequence>
        <TransitionSeries.Sequence
          durationInFrames={span("closing")}
          name="Closing"
        >
          <Closing copy={copy} />
        </TransitionSeries.Sequence>
      </TransitionSeries>
      <Sound
        length={length}
        lines={lines}
        music={MUSIC.file}
        musicFrom={musicFrom}
        voice={`voice/${ID}/${lang}`}
      />
    </>
  );
};

/** Frames of the video in `lang` at `fps`, for the composition. */
export const openGedcomFrames = (lang: Lang, fps: number): number =>
  Math.round(script(lang).length * fps);
