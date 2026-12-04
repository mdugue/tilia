import type { Marks } from "../marks";
// When the video "Open a GEDCOM file" says what: the scenes, and the spoken
// lines placed on the steps of the recording. The video, the subtitles
// (`bun run subtitles`) and the voice (`bun run voice`) all read it from
// here, so they stay in step.
import type { Lang } from "../parts/lang";
import type { Line, Scene } from "../parts/timing";
import { lineTimes, sceneStart } from "../parts/timing";
import { COPY } from "./copy";
import type { Copy } from "./copy";
import de from "./marks.de.json";
import en from "./marks.en.json";

export const ID = "open-gedcom";

/** Crossfade between two scenes. */
export const FADE_S = 0.5;

const MARKS: Record<Lang, Marks> = { de, en };

export interface Script {
  lang: Lang;
  copy: Copy;
  marks: Marks;
  /** A moment of the recording, in seconds from its first frame. */
  at: (id: string) => number;
  scenes: Record<"title" | "question" | "app" | "gains" | "closing", Scene>;
  /** When a scene starts, in seconds of the whole video. */
  start: (name: "title" | "question" | "app" | "gains" | "closing") => number;
  /** Length of the whole video in seconds. */
  length: number;
  lines: Line[];
}

export const script = (lang: Lang): Script => {
  const marks = MARKS[lang];
  const copy = COPY[lang];
  const at = (id: string): number =>
    marks.marks.find((entry) => entry.id === id)?.t ?? 0;
  const scenes = {
    title: { length: 4.5 },
    question: { length: 6.5 },
    // The recording plays to its end and rests a moment on the last picture.
    app: { length: Math.ceil(marks.duration + 1) },
    gains: { length: 8.5 },
    closing: { length: 6 },
  };
  const start = (name: keyof typeof scenes): number =>
    sceneStart(scenes, FADE_S, name);
  const length =
    Object.values(scenes).reduce((sum, scene) => sum + scene.length, 0) -
    FADE_S * (Object.keys(scenes).length - 1);
  const { say } = copy;
  const lines = lineTimes(
    [
      { at: start("title") + 0.4, id: "01-title", text: say.title },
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
      { at: start("closing") + 0.6, id: "09-closing", text: say.closing },
    ],
    length
  );
  return { at, copy, lang, length, lines, marks, scenes, start };
};
