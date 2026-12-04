// Writes the subtitles of a video as SRT, for the upload to YouTube:
// the spoken lines of a tutorial, at the times they are said.
//   bun run --filter @urahn/video subtitles --video <id> [--lang de]
import { mkdir } from "node:fs/promises";
import path from "node:path";

import { langFromArgs } from "../src/parts/lang";
import { plan } from "../src/parts/tutorial";
import { tutorialFromArgs } from "../src/videos";

const LANG = langFromArgs(process.argv);
const TUTORIAL = tutorialFromArgs(process.argv);
const OUT = path.join(import.meta.dir, "../out");
const MS_PER_S = 1000;
const S_PER_MIN = 60;
const MIN_PER_H = 60;

const pad = (value: number, width = 2): string =>
  String(value).padStart(width, "0");

const stamp = (seconds: number): string => {
  const ms = Math.round(seconds * MS_PER_S);
  const s = Math.floor(ms / MS_PER_S);
  const hours = Math.floor(s / S_PER_MIN / MIN_PER_H);
  const minutes = Math.floor(s / S_PER_MIN) % MIN_PER_H;
  return `${pad(hours)}:${pad(minutes)}:${pad(s % S_PER_MIN)},${pad(ms % MS_PER_S, 3)}`;
};

const srt = plan(TUTORIAL, LANG)
  .lines.map(
    (line, index) =>
      `${index + 1}\n${stamp(line.at)} --> ${stamp(line.until)}\n${line.text}\n`
  )
  .join("\n");
await mkdir(OUT, { recursive: true });
const file = path.join(OUT, `${TUTORIAL.id}.${LANG}.srt`);
await Bun.write(file, srt);
process.stdout.write(`Wrote ${path.relative(process.cwd(), file)}\n`);
