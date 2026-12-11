// A tutorial as a video and as its YouTube thumbnail. What it shows and
// when comes from `plan`; the app part is the recording of
// `bun run record --video <id>`.
import { Video } from "@remotion/media";
import { linearTiming, TransitionSeries } from "@remotion/transitions";
import { fade } from "@remotion/transitions/fade";
import { AbsoluteFill, staticFile, useVideoConfig } from "remotion";

import { TUTORIALS } from "../videos";
import { COLOR, DISPLAY, SANS } from "./brand";
import type { Lang } from "./lang";
import { Logo } from "./logo";
import { Opener } from "./opener";
import { Closing, Gains, Question } from "./scenes";
import { Screen } from "./screen";
import { Sound } from "./sound";
import { FPS } from "./timing";
import type { SceneName, Tutorial } from "./tutorial";
import { plan } from "./tutorial";

/** Props stay plain data, as Remotion wants them: the tutorial goes by its id. */
export interface TutorialProps extends Record<string, unknown> {
  video: string;
  lang: Lang;
}

const byId = (id: string): Tutorial => {
  const found = TUTORIALS.find((entry) => entry.id === id);
  if (!found) {
    throw new Error(`No tutorial "${id}".`);
  }
  return found;
};

/** The recording of a tutorial in a language, under `public/`. */
export const recordingOf = (id: string, lang: Lang): string =>
  `recordings/${id}.${lang}.mp4`;

export const TutorialVideo = ({ video, lang }: TutorialProps) => {
  const { fps } = useVideoConfig();
  const tutorial = byId(video);
  const { at, captions, claim, copy, length, lines, marks, musicFrom, scene } =
    plan(tutorial, lang);
  const frames = (seconds: number): number => Math.round(seconds * fps);
  const span = (name: SceneName): number =>
    frames(scene(name).to) - frames(scene(name).from);
  const fadeInto = (name: SceneName) =>
    linearTiming({ durationInFrames: frames(scene(name).fade) });
  const { beat } = tutorial.track;
  return (
    <>
      <TransitionSeries name="Scenes">
        <TransitionSeries.Sequence
          durationInFrames={span("title")}
          name="Title"
        >
          <Opener
            flight={tutorial.opener}
            picture={`openers/${tutorial.id}.${lang}.jpg`}
            seconds={scene("title").to - scene("title").from}
            subline={copy.subline}
            title={copy.title}
            tone={tutorial.tone}
          />
        </TransitionSeries.Sequence>
        <TransitionSeries.Sequence
          durationInFrames={span("question")}
          name="Question"
        >
          <Question
            chips={copy.chips}
            lead={copy.lead}
            question={copy.question}
            tone={tutorial.tone}
          />
        </TransitionSeries.Sequence>
        <TransitionSeries.Transition
          presentation={fade()}
          timing={fadeInto("app")}
        />
        <TransitionSeries.Sequence durationInFrames={span("app")} name="App">
          <Screen
            address="app.urahn.app"
            captions={captions}
            file={copy.file}
            marks={marks}
            recording={recordingOf(tutorial.id, lang)}
            shots={tutorial.shots(at)}
            tone={tutorial.tone}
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
          <Gains
            beat={beat}
            fadeIn={scene("gains").fade}
            gains={copy.gains}
            tone={tutorial.tone}
          />
        </TransitionSeries.Sequence>
        <TransitionSeries.Sequence
          durationInFrames={span("closing")}
          name="Closing"
        >
          <Closing beat={beat} claim={claim} tone={tutorial.tone} />
        </TransitionSeries.Sequence>
      </TransitionSeries>
      <Sound
        length={length}
        lines={lines}
        music={tutorial.track.file}
        musicFrom={musicFrom}
        voice={`voice/${tutorial.id}/${lang}`}
      />
    </>
  );
};

/** Frames of a tutorial in `lang`, for its composition. */
export const tutorialFrames = (tutorial: Tutorial, lang: Lang): number =>
  Math.round(plan(tutorial, lang).length * FPS);

const THUMB_WINDOW = { height: 560, width: 600 };

/**
 * The YouTube thumbnail: few words, large enough for a phone, and a part
 * of the recording beside them.
 */
export const TutorialThumbnail = ({ video, lang }: TutorialProps) => {
  const tutorial = byId(video);
  // A still has its own frame rate (1), which `trimBefore` counts in.
  const { fps } = useVideoConfig();
  const { at, copy, marks } = plan(tutorial, lang);
  const { thumb } = tutorial;
  const page = marks.viewport;
  return (
    <AbsoluteFill style={{ background: COLOR.page }}>
      <div
        style={{
          background: COLOR.raised,
          border: `1px solid ${COLOR.line}`,
          borderRadius: 22,
          boxShadow: "0 30px 80px rgba(29, 28, 26, 0.18)",
          height: THUMB_WINDOW.height,
          left: 700,
          overflow: "hidden",
          position: "absolute",
          top: 80,
          width: THUMB_WINDOW.width,
        }}
      >
        <div
          style={{
            height: page.height,
            left: 0,
            position: "absolute",
            scale: String(thumb.scale),
            top: 0,
            transformOrigin: "0 0",
            translate: `${THUMB_WINDOW.width / 2 - thumb.x * thumb.scale}px ${THUMB_WINDOW.height / 2 - thumb.y * thumb.scale}px`,
            width: page.width,
          }}
        >
          <Video
            muted
            src={staticFile(recordingOf(tutorial.id, lang))}
            style={{ height: page.height, width: page.width }}
            trimBefore={Math.round((at(thumb.at) + thumb.after) * fps)}
          />
        </div>
      </div>
      <div style={{ left: 72, position: "absolute", top: 150, width: 560 }}>
        <div
          style={{
            color: COLOR.text,
            fontFamily: DISPLAY,
            fontSize: 96,
            fontWeight: 700,
            letterSpacing: -3,
            lineHeight: 1,
          }}
        >
          {copy.thumb.lines[0]}
          <br />
          {copy.thumb.lines[1]}
        </div>
        <div
          style={{
            background: COLOR.text,
            borderRadius: 999,
            color: COLOR.raised,
            display: "inline-block",
            fontFamily: SANS,
            fontSize: 38,
            fontWeight: 600,
            marginTop: 40,
            padding: "14px 34px",
          }}
        >
          {copy.thumb.tag}
        </div>
      </div>
      <div
        style={{
          alignItems: "center",
          bottom: 56,
          display: "flex",
          gap: 16,
          left: 72,
          position: "absolute",
        }}
      >
        <Logo size={52} />
        <div
          style={{
            color: COLOR.text,
            fontFamily: DISPLAY,
            fontSize: 52,
            fontWeight: 700,
            letterSpacing: -1.5,
          }}
        >
          Urahn
        </div>
      </div>
    </AbsoluteFill>
  );
};
