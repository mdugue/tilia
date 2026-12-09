// "Open a GEDCOM file, free and without signing up": the demo family comes
// in as a GEDCOM file, dragged onto the overview of the empty first project.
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

export const OPEN_GEDCOM: Tutorial<StepId> = {
  copy: COPY,
  id: "open-gedcom",
  marks: { de, en, es, fr, pt },
  opener: { from: { x: 1080, y: 1240 }, to: { x: 1040, y: 900 }, turn: -10 },
  shots: (at) => [
    { at: 0, x: 640, y: 360, zoom: "wide" },
    // The file arrives and the summary of what it holds: one frame for
    // both, from the top of the summary to the foot of the offer, centred
    // on the offer so its "Choose a file…" stays in view.
    { at: at("drag") - 0.2, x: 756, y: 395, zoom: "near" },
    { at: at("close") + 0.1, x: 640, y: 360, zoom: "wide" },
    // The tree, to watch a branch open.
    { at: at("branch:move"), x: 600, y: 280, zoom: "close" },
  ],
  steps: [
    { id: "open" },
    { from: "drag", id: "drag" },
    { from: "summary", id: "summary" },
    { from: "close", id: "done", say: { after: 0.3, at: "overview" } },
    { from: "tree", id: "tree" },
  ],
  // The tree once the branch has opened and settled.
  thumb: { after: 1.5, at: "opened", scale: 1.45, x: 596, y: 290 },
  tone: TONES.forest,
  track: TRACKS.galaxies,
};
