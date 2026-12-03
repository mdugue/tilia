// "GEDCOM-Datei öffnen, kostenlos und ohne Anmeldung": about 40 seconds,
// without voice. The texts are written here; the app part comes from
// `bun run record` (marks.json and public/recordings/gedcom-oeffnen.mp4).
import { linearTiming, TransitionSeries } from "@remotion/transitions";
import { fade } from "@remotion/transitions/fade";
import {
  AbsoluteFill,
  Interactive,
  useCurrentFrame,
  useVideoConfig,
} from "remotion";

import type { Marks } from "../marks";
import { COLOR, DISPLAY, SANS } from "../parts/brand";
import { Logo } from "../parts/logo";
import { progress, rise } from "../parts/motion";
import { Screen } from "../parts/screen";
import recorded from "./marks.json";

const marks: Marks = recorded;
/** The recording plays to its end and rests a moment on the last picture. */
const SCREEN_S = Math.ceil(marks.duration + 1);
const FADE_FRAMES = 15;

const Title = () => {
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
        GEDCOM-Datei öffnen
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
        kostenlos und ohne Anmeldung
      </Interactive.Div>
    </AbsoluteFill>
  );
};

const SOURCES = [
  "Ancestry",
  "MyHeritage",
  "Ahnenblatt",
  "Gramps",
  "Family Tree Maker",
];

const Question = () => {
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
        Dein Stammbaum steckt
        <br />
        in einer GEDCOM-Datei?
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
        So heißen die Dateien, die diese Programme exportieren:
      </div>
      <div style={{ display: "flex", gap: 18, marginTop: 30 }}>
        {SOURCES.map((name, index) => (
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

const GAINS = [
  "Kein Konto, kein Abo",
  "Deine Daten bleiben auf deinem Gerät",
  "Nichts geht beim Import verloren",
  "Jederzeit zurück als GEDCOM",
];

const Gains = () => {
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
        {GAINS.map((text, index) => {
          const shown = progress(frame, (0.2 + index * 0.45) * fps, 0.6 * fps);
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

const Outro = () => {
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
      <div
        style={{
          ...rise(frame, 0, 0.6 * fps),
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
        name="Address"
        style={{
          ...rise(frame, 0.3 * fps, 0.6 * fps),
          background: COLOR.text,
          borderRadius: 999,
          color: COLOR.raised,
          fontFamily: SANS,
          fontSize: 52,
          fontWeight: 600,
          marginTop: 56,
          padding: "22px 54px",
        }}
      >
        app.urahn.app
      </Interactive.Div>
      <Interactive.Div
        name="Desktop note"
        style={{
          ...rise(frame, 0.6 * fps, 0.6 * fps),
          color: COLOR.muted,
          fontFamily: SANS,
          fontSize: 38,
          marginTop: 34,
        }}
      >
        Im Browser oder als App für Mac und Windows
      </Interactive.Div>
    </AbsoluteFill>
  );
};

/** Times in seconds of the recording; marks.json says when each step happened. */
const at = (id: string): number =>
  marks.marks.find((entry) => entry.id === id)?.t ?? 0;

export const GedcomOeffnen = () => {
  const { fps } = useVideoConfig();
  return (
    <TransitionSeries name="Szenen">
      <TransitionSeries.Sequence durationInFrames={3.2 * fps} name="Titel">
        <Title />
      </TransitionSeries.Sequence>
      <TransitionSeries.Transition
        presentation={fade()}
        timing={linearTiming({ durationInFrames: FADE_FRAMES })}
      />
      <TransitionSeries.Sequence durationInFrames={5 * fps} name="Frage">
        <Question />
      </TransitionSeries.Sequence>
      <TransitionSeries.Transition
        presentation={fade()}
        timing={linearTiming({ durationInFrames: FADE_FRAMES })}
      />
      <TransitionSeries.Sequence durationInFrames={SCREEN_S * fps} name="App">
        <Screen
          address="app.urahn.app"
          captions={[
            {
              from: 0,
              step: 1,
              text: "Öffne app.urahn.app, ohne Konto und ohne Installation",
              to: at("drag"),
            },
            {
              from: at("drag"),
              step: 2,
              text: "Zieh deine GEDCOM-Datei ins Fenster",
              to: at("summary"),
            },
            {
              from: at("summary"),
              step: 3,
              text: "Alles ist übernommen, auch was Urahn nicht kennt",
              to: at("close"),
            },
            {
              from: at("close"),
              step: 4,
              text: "Dein Projekt ist angelegt",
              to: at("tree"),
            },
            {
              from: at("tree"),
              step: 5,
              text: "Und schon siehst du deinen Stammbaum",
              to: SCREEN_S,
            },
          ]}
          file={{
            detail: "GEDCOM 5.5.1 · 34 Personen",
            name: "Familie Lindner.ged",
          }}
          marks={marks}
          recording="recordings/gedcom-oeffnen.mp4"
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
        timing={linearTiming({ durationInFrames: FADE_FRAMES })}
      />
      <TransitionSeries.Sequence durationInFrames={5.5 * fps} name="Vorteile">
        <Gains />
      </TransitionSeries.Sequence>
      <TransitionSeries.Transition
        presentation={fade()}
        timing={linearTiming({ durationInFrames: FADE_FRAMES })}
      />
      <TransitionSeries.Sequence durationInFrames={5 * fps} name="Abspann">
        <Outro />
      </TransitionSeries.Sequence>
    </TransitionSeries>
  );
};

/** Frames of the whole video at `fps`, for the composition. */
export const gedcomOeffnenFrames = (fps: number): number =>
  Math.round((3.2 + 5 + SCREEN_S + 5.5 + 5) * fps) - 4 * FADE_FRAMES;
