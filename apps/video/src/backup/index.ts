// "Back up and take it along": a backup from the status at the foot of the
// sidebar, then an export as GEDCOM that leaves out living people.
import { TRACKS } from "../parts/music";
import type { Tutorial } from "../parts/tutorial";
import { COPY } from "./copy";
import type { StepId } from "./copy";
import en from "./marks.en.json";

export const BACKUP: Tutorial<StepId> = {
  copy: COPY,
  id: "backup",
  marks: { en },
  shots: (at) => [
    { at: 0, x: 640, y: 360, zoom: 1 },
    // The status at the foot of the sidebar and what it opens.
    { at: at("status:move"), x: 300, y: 470, zoom: 1.6 },
    { at: at("export-dialog") - 0.2, x: 640, y: 360, zoom: 1.4 },
    // The choices for a GEDCOM file and the button that saves it.
    { at: at("private:move"), x: 560, y: 390, zoom: 1.7 },
    { at: at("exported"), x: 640, y: 360, zoom: 1 },
    // Backed up, says the status.
    { at: at("exported") + 1, x: 300, y: 600, zoom: 1.6 },
  ],
  steps: [
    { from: "where", id: "where" },
    { from: "backup", id: "backup" },
    { from: "export", id: "export", say: { after: 0.4, at: "export-dialog" } },
    { from: "private", id: "private", say: { at: "private:move" } },
    { from: "exported", id: "done" },
  ],
  thumb: { after: 1, at: "backed-up", scale: 1.2, x: 250, y: 470 },
  track: TRACKS.galaxies,
};
