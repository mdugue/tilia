import type { Marks } from "../marks";
// When the video "Open a GEDCOM file" says what: the scenes, and the spoken
// lines placed on the steps of the recording. The video, the subtitles
// (`bun run subtitles`) and the voice (`bun run voice`) all read it from
// here, so they stay in step.
import type { Lang } from "../parts/lang";
import type { Line, Placed } from "../parts/timing";
import { arrange, lineTimes } from "../parts/timing";
import { COPY } from "./copy";
import type { Copy } from "./copy";
import de from "./marks.de.json";
import en from "./marks.en.json";
import { beatInFile, MUSIC } from "./music";

export const ID = "open-gedcom";

/** Crossfade between two scenes; the logo at the end cuts in hard. */
const FADE_S = 0.4;
const BEATS_PER_BAR = 4;
/** The last picture of the recording stays at least this long. */
const REST_S = 0.5;
const CLOSING_BEATS = 16;
/**
 * The end line is said the way a spot ends: the name alone on the crash,
 * a breath, then the claim on the next bar, slower, with room after it.
 */
export const CLAIM_BEAT = 4;
const CLAIM_SPEED = 0.85;

/** Seconds of the video of beat `n`: the video's beats are the music's. */
const onBeat = (beat: number): number => beat * MUSIC.beat;

type SceneName = "title" | "question" | "app" | "gains" | "closing";

const MARKS: Record<Lang, Marks> = { de, en };

export interface Script {
  lang: Lang;
  copy: Copy;
  marks: Marks;
  /** A moment of the recording, in seconds from its first frame. */
  at: (id: string) => number;
  /** Where each scene sits in the video, in seconds. */
  scene: (name: SceneName) => Placed;
  /** When a scene's sequence starts (its fade-in included), in seconds. */
  start: (name: SceneName) => number;
  /** Seconds of the video at which the music file starts (negative: cut off). */
  musicFrom: number;
  /** Length of the whole video in seconds. */
  length: number;
  lines: Line[];
}

export const script = (lang: Lang): Script => {
  const marks = MARKS[lang];
  const copy = COPY[lang];
  const at = (id: string): number =>
    marks.marks.find((entry) => entry.id === id)?.t ?? 0;
  // Every scene is fully in view on the first beat of a bar, the video's
  // beats being those of the music. The recording takes as many bars as it
  // needs; the gains come in with the drums and the logo on the crash that
  // opens the next phrase.
  const bar = MUSIC.beat * BEATS_PER_BAR;
  const appBars = Math.ceil((marks.duration + REST_S - FADE_S) / bar);
  const beats = { app: 20, question: 8 };
  const gains = beats.app + appBars * BEATS_PER_BAR;
  const closing = gains + 16;
  const scene = arrange<SceneName>(
    [
      { at: 0, fade: 0, name: "title" },
      { at: onBeat(beats.question), fade: FADE_S, name: "question" },
      { at: onBeat(beats.app), fade: FADE_S, name: "app" },
      { at: onBeat(gains), fade: FADE_S, name: "gains" },
      { at: onBeat(closing), fade: 0, name: "closing" },
    ],
    onBeat(closing + CLOSING_BEATS)
  );
  const start = (name: SceneName): number => scene(name).from;
  const length = scene("closing").to;
  // The drums of the music come in where the gains do.
  const musicFrom = onBeat(gains) - beatInFile(MUSIC.drop);
  const { say } = copy;
  const lines = lineTimes(
    [
      { at: start("title") + 0.3, id: "01-title", text: say.title },
      { at: start("question") + 0.4, id: "02-question", text: say.question },
      { at: start("app") + 0.2, id: "03-open", text: say.open },
      { at: start("app") + at("drag"), id: "04-drag", text: say.drag },
      { at: start("app") + at("summary"), id: "05-summary", text: say.summary },
      {
        at: start("app") + at("overview") + 0.3,
        id: "06-done",
        text: say.done,
      },
      { at: start("app") + at("tree"), id: "07-tree", text: say.tree },
      { at: start("gains") + 0.3, id: "08-gains", text: say.gains },
      { at: start("closing"), id: "09-brand", text: say.brand },
      {
        at: start("closing") + onBeat(CLAIM_BEAT),
        id: "10-claim",
        speed: CLAIM_SPEED,
        text: say.claim,
      },
    ],
    length
  );
  return { at, copy, lang, length, lines, marks, musicFrom, scene, start };
};
