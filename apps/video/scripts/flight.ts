// Makes the opening shot of a tutorial (`src/parts/paper-opener.tsx`) from
// the frames and the still that `scripts/paper` at the root rendered. Writes
// `public/paper/<id>.mp4`, as long as the title scene, and `<id>.jpg`, the
// ground of the YouTube thumbnail. Neither holds a word, so one pair serves
// every language.
//
//   bun run --filter @urahn/video flight --video kinship \
//     --frames <folder with 000.png …> --still <kinship.png>
import { readdir } from "node:fs/promises";
import path from "node:path";
import { parseArgs } from "node:util";

import { FPS } from "../src/parts/timing";
import { langsOf, plan } from "../src/parts/tutorial";
import { tutorialFromArgs } from "../src/videos";

const TARGET = path.join(import.meta.dir, "../public/paper");
/** The camera rests on the still for the end of the scene. */
const REST_S = 0.35;
/** The last frames melt into the still, which is rendered more finely. */
const MELT_S = 0.25;

const run = async (args: readonly string[]): Promise<void> => {
  const ffmpeg = Bun.spawn(["ffmpeg", "-y", "-loglevel", "error", ...args], {
    stderr: "inherit",
  });
  if ((await ffmpeg.exited) !== 0) {
    throw new Error("ffmpeg failed.");
  }
};

const { values } = parseArgs({
  allowPositionals: true,
  args: process.argv.slice(2),
  options: {
    frames: { type: "string" },
    still: { type: "string" },
    video: { type: "string" },
  },
});
const { frames, still } = values;
if (!(frames && still)) {
  throw new Error(
    "Say where the frames (--frames) and the still (--still) are."
  );
}
const tutorial = tutorialFromArgs(process.argv);
const [lang] = langsOf(tutorial);
if (!lang) {
  throw new Error(`"${tutorial.id}" has no recording yet.`);
}
const { to } = plan(tutorial, lang).scene("title");
const pictures = await readdir(frames);
const count = pictures.filter((name) => name.endsWith(".png")).length;
const flying = to - REST_S;
// The flight is stretched to its time, and what lies between two frames is
// worked out from how the picture moves.
const rate = count / flying;
await run([
  "-framerate",
  rate.toFixed(4),
  "-i",
  path.join(frames, "%03d.png"),
  "-loop",
  "1",
  "-t",
  String(to),
  "-i",
  still,
  "-filter_complex",
  [
    `[0]scale=1920:1080:flags=lanczos,minterpolate=fps=${FPS}:mi_mode=mci:mc_mode=aobmc:me_mode=bidir:vsbmc=1,tpad=stop_mode=clone:stop_duration=1,format=yuv444p,settb=AVTB[flight]`,
    `[1]scale=1920:1080:flags=lanczos,fps=${FPS},format=yuv444p,settb=AVTB[still]`,
    `[flight][still]xfade=duration=${MELT_S}:offset=${(flying - MELT_S).toFixed(3)},trim=duration=${to},format=yuv420p`,
  ].join(";"),
  "-frames:v",
  String(Math.round(to * FPS)),
  "-r",
  String(FPS),
  "-c:v",
  "libx264",
  "-preset",
  "slow",
  "-crf",
  "19",
  "-an",
  "-movflags",
  "+faststart",
  path.join(TARGET, `${tutorial.id}.mp4`),
]);
await run([
  "-i",
  still,
  "-vf",
  "scale=1920:1080:flags=lanczos",
  "-q:v",
  "3",
  path.join(TARGET, `${tutorial.id}.jpg`),
]);
process.stdout.write(`Wrote public/paper/${tutorial.id}.mp4 and .jpg\n`);
