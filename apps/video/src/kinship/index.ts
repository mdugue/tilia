// "How are two people related?": Kinship with Sabine Wolf as person A and
// first her uncle, then an ancestor eight generations up as person B.
import { TRACKS } from "../parts/music";
import type { Tutorial } from "../parts/tutorial";
import { COPY } from "./copy";
import type { StepId } from "./copy";
import en from "./marks.en.json";

export const KINSHIP: Tutorial<StepId> = {
  copy: COPY,
  id: "kinship",
  marks: { en },
  shots: (at) => [
    { at: 0, x: 640, y: 360, zoom: 1 },
    // The two fields, Sabine Wolf already in the first.
    { at: at("kinship") + 0.3, x: 760, y: 220, zoom: 1.4 },
    // The person search: what is typed and who it finds.
    { at: at("first-search") - 0.3, x: 640, y: 260, zoom: 1.5 },
    // The answer, the path between the two and the numbers beside it.
    { at: at("first-result"), x: 760, y: 430, zoom: 1.25 },
    { at: at("second:move"), x: 760, y: 220, zoom: 1.4 },
    { at: at("second-search") - 0.3, x: 640, y: 220, zoom: 1.5 },
    { at: at("second-result"), x: 760, y: 400, zoom: 1.25 },
    // Two ways related: the list of both.
    { at: at("second-result") + 2.6, x: 760, y: 300, zoom: 1.45 },
  ],
  steps: [
    { id: "open" },
    { from: "first", id: "pick" },
    { from: "first-result", id: "result", say: { after: 0.3 } },
    { from: "second", id: "further" },
  ],
  thumb: { after: 1.5, at: "first-result", scale: 1.05, x: 470, y: 400 },
  track: TRACKS.chill,
};
