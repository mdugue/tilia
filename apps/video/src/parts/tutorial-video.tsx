// A tutorial as a video and as its YouTube thumbnail. What it shows and
// when comes from `plan`; the app part is the recording of
// `bun run record --video <id>`.
import { linearTiming, TransitionSeries } from "@remotion/transitions";
import { fade } from "@remotion/transitions/fade";
import { useVideoConfig } from "remotion";

import { TUTORIALS } from "../videos";
import type { Lang } from "./lang";
import { PaperCover, PaperOpener } from "./paper-opener";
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
          <PaperOpener
            id={tutorial.id}
            seconds={scene("title").to - scene("title").from}
            tone={tutorial.tone}
            words={copy.thumb}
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

/** The YouTube thumbnail: where the opening shot lands, with the same words. */
export const TutorialThumbnail = ({ video, lang }: TutorialProps) => {
  const { copy } = plan(byId(video), lang);
  return <PaperCover id={video} tone={byId(video).tone} words={copy.thumb} />;
};
