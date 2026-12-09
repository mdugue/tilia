// What a tutorial is made of, and where everything in it falls. Every
// tutorial runs the same way: title, the question it answers, the app at
// work (a recording by `scripts/record.ts`), the gains, the logo. The video,
// its subtitles (`bun run subtitles`) and its voice (`bun run voice`) all
// take their times from `plan`, so they stay in step.
import type { Marks } from "../marks";
import type { Tone } from "./brand";
import type { Shot } from "./camera";
import { LANGS } from "./lang";
import type { Lang } from "./lang";
import type { Track } from "./music";
import { beatInFile } from "./music";
import type { Flight } from "./opener";
import type { Caption, DraggedFile } from "./screen";
import type { Line, Placed } from "./timing";
import { arrange, CLAIM_BEAT, lineTimes } from "./timing";

export interface StepCopy {
  /** What the caption under the window says during the step. */
  caption: string;
  /** What is said when the step begins; some steps only show. */
  say?: string;
}

/** Everything a tutorial shows and says in one language. */
export interface TutorialCopy<StepId extends string> {
  title: string;
  subline: string;
  question: readonly [string, string];
  /** A line under the question, and names it leads to, shown as chips. */
  lead?: string;
  chips?: readonly string[];
  /** A file the pointer carries into the window, if the tutorial needs one. */
  file?: DraggedFile;
  steps: Record<StepId, StepCopy>;
  gains: readonly string[];
  say: { title: string; question: string; gains: string };
  /** The YouTube thumbnail: two short lines and a tag. */
  thumb: { lines: readonly [string, string]; tag: string };
}

/** One step of the app part, placed on the marks of the recording. */
export interface Step<StepId extends string> {
  id: StepId;
  /** The mark where its caption starts; the first step starts with the recording. */
  from?: string;
  /** When its line is said, if not on `from`: another mark, and seconds after it. */
  say?: { at?: string; after?: number };
}

export interface Tutorial<StepId extends string = string> {
  /** Names the composition, the recording, the voice and the files of the video. */
  id: string;
  track: Track;
  steps: readonly Step<StepId>[];
  copy: Partial<Record<Lang, TutorialCopy<StepId>>>;
  /** What `bun run record` wrote, per language recorded so far. */
  marks: Partial<Record<Lang, Marks>>;
  /**
   * The opening shot under the title: where the camera glides over the
   * picture `bun run opener` took (`public/openers/<id>.<lang>.jpg`).
   */
  opener: Flight;
  /** Where the camera looks over the recording, given the time of each mark. */
  shots: (at: (id: string) => number) => Shot[];
  /** The part of the recording the thumbnail shows: from a mark on, which page pixels, how close. */
  thumb: { at: string; after: number; x: number; y: number; scale: number };
  /** The colour of the topic, shared with its YouTube thumbnail. */
  tone: Tone;
}

/** The end line of every tutorial, said on the logo. */
const CLOSING: Record<Lang, { brand: string; claim: string }> = {
  de: { brand: "Urahn.", claim: "Familienforschung, die bei dir bleibt." },
  en: { brand: "Urahn.", claim: "Family history that stays with you." },
  es: { brand: "Urahn.", claim: "Tu historia familiar, siempre contigo." },
  fr: { brand: "Urahn.", claim: "Votre histoire familiale reste chez vous." },
  pt: { brand: "Urahn.", claim: "Sua história de família fica com você." },
};

/** Crossfade between two scenes; the logo cuts in hard. */
const FADE_S = 0.4;
const BEATS_PER_BAR = 4;
/** The last picture of the recording stays at least this long. */
const REST_S = 0.5;
/** The title stays at least this long, the question at least the second. */
const TITLE_S = 2.9;
const QUESTION_S = 5.5;
/** The claim is said slower than the rest. */
const CLAIM_SPEED = 0.85;
/** How long after the start of its scene a line is said. */
const LINE_DELAY = { app: 0.2, gains: 0.3, question: 0.15, title: 0.3 };

export type SceneName = "title" | "question" | "app" | "gains" | "closing";

export interface Plan<StepId extends string = string> {
  lang: Lang;
  copy: TutorialCopy<StepId>;
  claim: string;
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
  /** The captions under the window, in seconds of the recording. */
  captions: Caption[];
}

/** The languages a tutorial has both words and a recording for. */
export const langsOf = (tutorial: Tutorial): Lang[] =>
  LANGS.filter(
    (lang) =>
      tutorial.marks[lang] !== undefined && tutorial.copy[lang] !== undefined
  );

const pad = (n: number): string => String(n).padStart(2, "0");

export const plan = <StepId extends string>(
  tutorial: Tutorial<StepId>,
  lang: Lang
): Plan<StepId> => {
  const copy = tutorial.copy[lang];
  const marks = tutorial.marks[lang];
  if (!copy || !marks) {
    throw new Error(
      `"${tutorial.id}" has no words or no recording in ${lang}.`
    );
  }
  const { track } = tutorial;
  const at = (id: string): number => {
    const found = marks.marks.find((entry) => entry.id === id);
    if (!found) {
      throw new Error(`The recording of "${tutorial.id}" has no mark "${id}".`);
    }
    return found.t;
  };
  // The video's beats are the music's, and every scene is fully in view on
  // the first beat of a bar: the question and the app on the first bars
  // that leave the scene before them its time, the gains where the music
  // has them, after as many bars of the app as the recording needs.
  const bar = track.beat * BEATS_PER_BAR;
  const onBeat = (beat: number): number => beat * track.beat;
  const barFrom = (seconds: number): number =>
    Math.ceil(seconds / bar) * BEATS_PER_BAR;
  const question = barFrom(TITLE_S);
  const app = barFrom(onBeat(question) + QUESTION_S);
  const appBars = Math.ceil((marks.duration + REST_S - FADE_S) / bar);
  const gains = app + appBars * BEATS_PER_BAR;
  const closing = gains + track.logo - track.gains;
  const scene = arrange<SceneName>(
    [
      { at: 0, fade: 0, name: "title" },
      // Out of the dark opening shot with a cut on the beat; a fade from
      // dark to light passes through a dull grey.
      { at: onBeat(question), fade: 0, name: "question" },
      { at: onBeat(app), fade: FADE_S, name: "app" },
      { at: onBeat(gains), fade: FADE_S, name: "gains" },
      { at: onBeat(closing), fade: 0, name: "closing" },
    ],
    onBeat(closing + track.tail)
  );
  const start = (name: SceneName): number => scene(name).from;
  const length = scene("closing").to;
  const appEnd = scene("app").to - start("app");

  const captions: Caption[] = tutorial.steps.map((step, index) => {
    const next = tutorial.steps[index + 1];
    return {
      from: step.from ? at(step.from) : 0,
      step: index + 1,
      text: copy.steps[step.id].caption,
      to: next?.from ? at(next.from) : appEnd,
    };
  });
  const said = tutorial.steps.flatMap((step) => {
    const text = copy.steps[step.id].say;
    if (!text) {
      return [];
    }
    const mark = step.say?.at ?? step.from;
    const after = step.say?.after ?? (mark ? 0 : LINE_DELAY.app);
    return [
      { at: start("app") + (mark ? at(mark) : 0) + after, id: step.id, text },
    ];
  });
  const closingLines = CLOSING[lang];
  const spoken = [
    {
      at: start("title") + LINE_DELAY.title,
      id: "title",
      text: copy.say.title,
    },
    {
      at: start("question") + LINE_DELAY.question,
      id: "question",
      text: copy.say.question,
    },
    ...said,
    {
      at: start("gains") + LINE_DELAY.gains,
      id: "gains",
      text: copy.say.gains,
    },
    { at: start("closing"), id: "brand", text: closingLines.brand },
    {
      at: start("closing") + onBeat(CLAIM_BEAT),
      id: "claim",
      speed: CLAIM_SPEED,
      text: closingLines.claim,
    },
  ];
  const lines = lineTimes(
    spoken.map((line, index) => ({
      ...line,
      id: `${pad(index + 1)}-${line.id}`,
    })),
    length
  );
  // The gains come in where the music has them.
  const musicFrom = onBeat(gains) - beatInFile(track, track.gains);
  return {
    at,
    captions,
    claim: closingLines.claim,
    copy,
    lang,
    length,
    lines,
    marks,
    musicFrom,
    scene,
    start,
  };
};
