// "Open a GEDCOM file, free and without signing up": the demo family comes
// in as a GEDCOM file, dragged onto the start page.
import { TRACKS } from "../parts/music";
import type { Tutorial } from "../parts/tutorial";
import { COPY } from "./copy";
import type { StepId } from "./copy";
import de from "./marks.de.json";
import en from "./marks.en.json";

export const OPEN_GEDCOM: Tutorial<StepId> = {
  copy: COPY,
  id: "open-gedcom",
  marks: { de, en },
  shots: (at) => [
    { at: 0, x: 640, y: 360, zoom: 1 },
    { at: at("drag") - 0.2, x: 640, y: 560, zoom: 1.45 },
    { at: at("summary") - 0.3, x: 640, y: 360, zoom: 1.4 },
    { at: at("close") + 0.2, x: 640, y: 360, zoom: 1 },
    { at: at("to-tree:move"), x: 900, y: 360, zoom: 1.35 },
    { at: at("to-tree"), x: 640, y: 360, zoom: 1 },
    // Only the tree, without the columns beside it.
    { at: at("branch:move"), x: 596, y: 260, zoom: 1.75 },
    { at: at("opened") + 0.6, x: 596, y: 330, zoom: 1.75 },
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
  track: TRACKS.galaxies,
};
