// "Three views of your family": tree, fan chart and pedigree of Sabine Wolf,
// then her mother at the center.
import { TRACKS } from "../parts/music";
import type { Tutorial } from "../parts/tutorial";
import { COPY } from "./copy";
import type { StepId } from "./copy";
import en from "./marks.en.json";

export const VIEWS: Tutorial<StepId> = {
  copy: COPY,
  id: "views",
  marks: { en },
  shots: (at) => [
    { at: 0, x: 600, y: 380, zoom: 1.2 },
    // The switch between the three views, top right.
    { at: at("fan:move"), x: 1000, y: 200, zoom: 1.4 },
    { at: at("fan-shown") - 0.6, x: 580, y: 400, zoom: 1.3 },
    { at: at("pedigree:move"), x: 1000, y: 200, zoom: 1.4 },
    { at: at("pedigree-shown") - 0.6, x: 560, y: 380, zoom: 1.4 },
    // The number of generations, top left.
    { at: at("generations:move"), x: 420, y: 200, zoom: 1.7 },
    // Four generations fill the chart.
    { at: at("three-shown") - 0.6, x: 600, y: 430, zoom: 1.8 },
    { at: at("root-shown") - 0.6, x: 620, y: 400, zoom: 1.6 },
    { at: at("tree:move"), x: 1000, y: 200, zoom: 1.4 },
    { at: at("tree-shown") - 0.6, x: 600, y: 360, zoom: 1.2 },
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
