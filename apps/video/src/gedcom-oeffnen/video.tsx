// "GEDCOM-Datei öffnen, kostenlos und ohne Anmeldung". What is said and
// when lives in `script.ts`; the app part comes from `bun run record`
// (marks.json and public/recordings/gedcom-oeffnen.mp4).
import { linearTiming, TransitionSeries } from "@remotion/transitions";
import { fade } from "@remotion/transitions/fade";
import {
  AbsoluteFill,
  Interactive,
  useCurrentFrame,
  useVideoConfig,
} from "remotion";

import { COLOR, DISPLAY, SANS } from "../parts/brand";
import { Logo } from "../parts/logo";
import { progress, rise } from "../parts/motion";
import { Screen } from "../parts/screen";
import { Sound } from "../parts/sound";
import { at, FADE_S, ID, LENGTH_S, LINES, marks, SCENES } from "./script";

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
        Dein Stammbaum liegt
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
        So geben ihn viele Programme heraus:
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
  "Deine Daten bleiben bei dir",
  "Nichts geht verloren",
  "Alles jederzeit wieder mitnehmen",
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
          const shown = progress(frame, (0.3 + index * 1.4) * fps, 0.6 * fps);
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

const Closing = () => {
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
        name="Claim"
        style={{
          ...rise(frame, 0.3 * fps, 0.6 * fps),
          color: COLOR.muted,
          fontFamily: SANS,
          fontSize: 50,
          marginTop: 26,
        }}
      >
        Familienforschung, die bei dir bleibt.
      </Interactive.Div>
      <Interactive.Div
        name="Address"
        style={{
          ...rise(frame, 0.7 * fps, 0.6 * fps),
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

export const GedcomOeffnen = () => {
  const { fps } = useVideoConfig();
  const fadeTiming = linearTiming({
    durationInFrames: Math.round(FADE_S * fps),
  });
  return (
    <>
      <TransitionSeries name="Szenen">
        <TransitionSeries.Sequence
          durationInFrames={SCENES.title.length * fps}
          name="Titel"
        >
          <Title />
        </TransitionSeries.Sequence>
        <TransitionSeries.Transition
          presentation={fade()}
          timing={fadeTiming}
        />
        <TransitionSeries.Sequence
          durationInFrames={SCENES.question.length * fps}
          name="Frage"
        >
          <Question />
        </TransitionSeries.Sequence>
        <TransitionSeries.Transition
          presentation={fade()}
          timing={fadeTiming}
        />
        <TransitionSeries.Sequence
          durationInFrames={SCENES.app.length * fps}
          name="App"
        >
          <Screen
            address="app.urahn.app"
            captions={[
              {
                from: 0,
                step: 1,
                text: "Öffne Urahn im Browser",
                to: at("drag"),
              },
              {
                from: at("drag"),
                step: 2,
                text: "Zieh deine Datei ins Fenster",
                to: at("summary"),
              },
              {
                from: at("summary"),
                step: 3,
                text: "Alles ist angekommen",
                to: at("close"),
              },
              {
                from: at("close"),
                step: 4,
                text: "Dein Projekt ist fertig",
                to: at("tree"),
              },
              {
                from: at("tree"),
                step: 5,
                text: "Stöbere in deiner Familie",
                to: SCENES.app.length,
              },
            ]}
            file={{ detail: "34 Personen", name: "Familie Lindner.ged" }}
            marks={marks}
            recording={`recordings/${ID}.mp4`}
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
          timing={fadeTiming}
        />
        <TransitionSeries.Sequence
          durationInFrames={SCENES.gains.length * fps}
          name="Vorteile"
        >
          <Gains />
        </TransitionSeries.Sequence>
        <TransitionSeries.Transition
          presentation={fade()}
          timing={fadeTiming}
        />
        <TransitionSeries.Sequence
          durationInFrames={SCENES.closing.length * fps}
          name="Abspann"
        >
          <Closing />
        </TransitionSeries.Sequence>
      </TransitionSeries>
      <Sound
        length={LENGTH_S}
        lines={LINES}
        music="music/gedcom-oeffnen.mp3"
        video={ID}
      />
    </>
  );
};

/** Frames of the whole video at `fps`, for the composition. */
export const gedcomOeffnenFrames = (fps: number): number =>
  Math.round(LENGTH_S * fps);
