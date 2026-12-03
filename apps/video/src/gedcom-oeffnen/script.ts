// Everything the video says and when: the scenes, the spoken lines and the
// captions. The video, the subtitle file (`bun run subtitles`) and the
// voice (`bun run voice`) all read it from here, so they stay in step.
import type { Marks } from "../marks";
import type { Line, Scene } from "../parts/timing";
import { lineTimes, sceneStart } from "../parts/timing";
import recorded from "./marks.json";

export const ID = "gedcom-oeffnen";
export const marks: Marks = recorded;

/** A moment of the recording, in seconds from its first frame. */
export const at = (id: string): number =>
  marks.marks.find((entry) => entry.id === id)?.t ?? 0;

/** Crossfade between two scenes. */
export const FADE_S = 0.5;

export const SCENES = {
  title: { length: 4.5 },
  question: { length: 6.5 },
  // The recording plays to its end and rests a moment on the last picture.
  app: { length: Math.ceil(marks.duration + 1) },
  gains: { length: 8.5 },
  closing: { length: 6 },
} satisfies Record<string, Scene>;

/** When a scene starts, in seconds of the whole video. */
export const start = (name: keyof typeof SCENES): number =>
  sceneStart(SCENES, FADE_S, name);
export const LENGTH_S =
  Object.values(SCENES).reduce((sum, scene) => sum + scene.length, 0) -
  FADE_S * 4;

/** What is said, and from when (seconds of the whole video). */
export const LINES: Line[] = lineTimes(
  [
    {
      at: start("title") + 0.4,
      id: "01-titel",
      text: "So öffnest du eine GEDCOM-Datei, kostenlos und ohne Anmeldung.",
    },
    {
      at: start("question") + 0.4,
      id: "02-frage",
      text: "Viele Programme wie Ancestry, MyHeritage oder Ahnenblatt geben deinen Stammbaum so heraus.",
    },
    {
      at: start("app") + 0.2,
      id: "03-oeffnen",
      text: "Öffne Urahn im Browser.",
    },
    {
      at: start("app") + at("drag"),
      id: "04-ziehen",
      text: "Zieh die Datei einfach ins Fenster.",
    },
    {
      at: start("app") + at("summary"),
      id: "05-angekommen",
      text: "Urahn zeigt dir, was angekommen ist. Auch Unbekanntes bleibt erhalten.",
    },
    {
      at: start("app") + at("overview") + 0.3,
      id: "06-fertig",
      text: "Schon ist dein Projekt angelegt.",
    },
    {
      at: start("app") + at("tree"),
      id: "07-stammbaum",
      text: "Und da ist deine Familie. Klapp Zweige auf und stöbere in Ruhe.",
    },
    {
      at: start("gains") + 0.3,
      id: "08-vorteile",
      text: "Du brauchst kein Konto und kein Abo. Deine Daten bleiben bei dir. Und alles kannst du jederzeit wieder mitnehmen.",
    },
    {
      at: start("closing") + 0.6,
      id: "09-abspann",
      text: "Urahn. Familienforschung, die bei dir bleibt.",
    },
  ],
  LENGTH_S
);
