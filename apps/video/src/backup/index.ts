// "Back up and take it along": a backup from the status at the foot of the
// sidebar, then an export as GEDCOM with the media files, which may leave
// out living people.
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

export const BACKUP: Tutorial<StepId> = {
  copy: COPY,
  id: "backup",
  marks: { de, en, es, fr, pt },
  opener: { from: { x: 1000, y: 1210 }, to: { x: 1400, y: 1130 }, turn: -18 },
  shots: (at) => [
    { at: 0, x: 640, y: 360, zoom: "wide" },
    // The status at the foot of the sidebar and what it opens.
    { at: at("status:move"), x: 300, y: 470, zoom: "close" },
    // The export: its choices and the button that saves it.
    { at: at("export-dialog") - 0.2, x: 640, y: 360, zoom: "near" },
    { at: at("exported"), x: 640, y: 360, zoom: "wide" },
  ],
  steps: [
    { from: "where", id: "where" },
    { from: "backup", id: "backup" },
    { from: "export", id: "export", say: { after: 0.4, at: "export-dialog" } },
    { from: "media", id: "media", say: { at: "media:move" } },
    { from: "private", id: "private", say: { at: "private:move" } },
    { from: "exported", id: "done" },
  ],
  thumb: { after: 1, at: "backed-up", scale: 1.2, x: 250, y: 470 },
  tone: TONES.backup,
  track: TRACKS.blesk,
};
