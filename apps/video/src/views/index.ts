// "Three views of your family": tree, fan chart and pedigree of Sabine Wolf,
// then her mother at the center.
import { TRACKS } from "../parts/music";
import type { Tutorial } from "../parts/tutorial";
import { COPY } from "./copy";
import type { StepId } from "./copy";
import de from "./marks.de.json";
import en from "./marks.en.json";
import es from "./marks.es.json";
import fr from "./marks.fr.json";
import pt from "./marks.pt.json";

export const VIEWS: Tutorial<StepId> = {
  copy: COPY,
  id: "views",
  marks: { de, en, es, fr, pt },
  opener: { from: { x: 1240, y: 760 }, to: { x: 1500, y: 420 }, turn: 28 },
  shots: (at) => [
    // Charts are about how things lie to each other: they stay whole.
    { at: 0, x: 640, y: 360, zoom: "wide" },
    // The small menu for the number of generations.
    { at: at("generations:move"), x: 400, y: 230, zoom: "close" },
    { at: at("three-shown") - 0.4, x: 640, y: 360, zoom: "wide" },
  ],
  steps: [
    { id: "tree" },
    { from: "fan", id: "fan" },
    { from: "pedigree", id: "pedigree" },
    { from: "generations", id: "generations" },
    { from: "root", id: "root" },
    { from: "tree", id: "back" },
  ],
  thumb: { after: 1.5, at: "tree-shown", scale: 1.05, x: 690, y: 400 },
  track: TRACKS.chill,
};
