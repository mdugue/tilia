// "How are two people related?": Kinship, first an uncle and the path
// through the grandparents, then a half great-uncle nine generations back,
// related in two ways; the camera then follows the whole path in silence.
import { TONES } from "../parts/brand";
import { TRACKS } from "../parts/music";
import type { Tutorial } from "../parts/tutorial";
import { COPY } from "./copy";
import type { StepId } from "./copy";
import de from "./marks.de.json";
import en from "./marks.en.json";
import es from "./marks.es.json";
import fr from "./marks.fr.json";
import pt from "./marks.pt.json";

export const KINSHIP: Tutorial<StepId> = {
  copy: COPY,
  id: "kinship",
  marks: { de, en, es, fr, pt },
  opener: { from: { x: 1164, y: 640 }, to: { x: 1164, y: 200 }, turn: -8 },
  shots: (at) => [
    { at: 0, x: 640, y: 360, zoom: "wide" },
    // Each answer: the two facing each other, the word between them and
    // the sentences under it.
    { at: at("first-result") + 0.2, x: 700, y: 330, zoom: "near" },
    // The path is about how people lie to each other: it stays whole.
    { at: at("path"), x: 640, y: 360, zoom: "wide" },
    { at: at("second-result") + 0.2, x: 700, y: 330, zoom: "near" },
    { at: at("far"), x: 640, y: 360, zoom: "wide" },
  ],
  steps: [
    { id: "open" },
    { from: "first", id: "pick" },
    { from: "first-result", id: "result", say: { after: 0.3 } },
    { from: "path", id: "path", say: { after: 0.6 } },
    { from: "second", id: "further" },
    { from: "second-result", id: "ways", say: { after: 0.3 } },
  ],
  thumb: { after: 1.5, at: "first-result", scale: 1.05, x: 560, y: 300 },
  tone: TONES.berry,
  track: TRACKS.zephira,
};
