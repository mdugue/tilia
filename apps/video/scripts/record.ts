// Records the app for a tutorial (see `recorder.ts`).
//
//   bun run --filter @urahn/web build
//   bun run --filter @urahn/video record --video add-relatives   # English
//   bun run --filter @urahn/video record --video open-gedcom --lang de
import { langFromArgs } from "../src/parts/lang";
import { tutorialFromArgs } from "../src/videos";
import { record } from "./recorder";
import type { Recording } from "./recorder";
import { ADD_RELATIVES } from "./steps/add-relatives";
import { BACKUP } from "./steps/backup";
import { KINSHIP } from "./steps/kinship";
import { OPEN_GEDCOM } from "./steps/open-gedcom";
import { VIEWS } from "./steps/views";

const RECORDINGS: Record<string, Recording> = {
  "add-relatives": ADD_RELATIVES,
  backup: BACKUP,
  kinship: KINSHIP,
  "open-gedcom": OPEN_GEDCOM,
  views: VIEWS,
};

const { id } = tutorialFromArgs(process.argv);
const recording = RECORDINGS[id];
if (!recording) {
  throw new Error(`No steps for "${id}" in scripts/steps.`);
}
await record(id, langFromArgs(process.argv), recording);
