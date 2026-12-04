// "Add relatives": a partner and a child for Sabine Wolf, added in the
// tree's edit mode and saved in one step.
import { TRACKS } from "../parts/music";
import type { Tutorial } from "../parts/tutorial";
import { COPY } from "./copy";
import type { StepId } from "./copy";
import en from "./marks.en.json";

export const ADD_RELATIVES: Tutorial<StepId> = {
  copy: COPY,
  id: "add-relatives",
  marks: { en },
  shots: (at) => [
    { at: 0, x: 640, y: 360, zoom: 1 },
    // The header, where Edit and later Save sit, with the tree below.
    { at: at("edit:move"), x: 823, y: 220, zoom: 1.4 },
    // The lower tree, where the empty places appear around Sabine Wolf.
    { at: at("editing") + 0.4, x: 600, y: 500, zoom: 1.4 },
    // The person search: its field and the line that creates the person.
    { at: at("partner-search") - 0.3, x: 640, y: 250, zoom: 1.5 },
    { at: at("partner-added"), x: 600, y: 520, zoom: 1.4 },
    { at: at("child-search") - 0.3, x: 640, y: 250, zoom: 1.5 },
    { at: at("child-added"), x: 600, y: 540, zoom: 1.4 },
    { at: at("save:move") - 0.6, x: 823, y: 220, zoom: 1.4 },
    { at: at("saved") + 0.3, x: 640, y: 360, zoom: 1 },
    { at: at("saved") + 1.8, x: 620, y: 520, zoom: 1.4 },
  ],
  steps: [
    { id: "tree" },
    { from: "edit", id: "edit" },
    { from: "partner", id: "partner" },
    { from: "child", id: "child" },
    { from: "child-added", id: "save", say: { at: "save:move" } },
    { from: "saved", id: "done", say: { after: 2.4 } },
  ],
  thumb: { after: 1.5, at: "saved", scale: 1.45, x: 640, y: 520 },
  track: TRACKS.blesk,
};
