// "Add relatives": a partner and a child for Sabine Wolf, added in the
// tree's edit mode and saved in one step.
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

export const ADD_RELATIVES: Tutorial<StepId> = {
  copy: COPY,
  id: "add-relatives",
  marks: { de, en, es, fr, pt },
  opener: { from: { x: 1010, y: 560 }, to: { x: 900, y: 230 }, turn: 12 },
  shots: (at) => [
    { at: 0, x: 640, y: 360, zoom: "wide" },
    // While editing: the empty places, the person search and who is added,
    // all in one frame. Save sits outside it, so the camera goes back first.
    { at: at("editing"), x: 600, y: 400, zoom: "near" },
    { at: at("save:move"), x: 640, y: 360, zoom: "wide" },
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
  tone: TONES.petrol,
  track: TRACKS.prettyjohn,
};
