// Speaks the lines of a video into `public/voice/<video>/<line>.wav`, on this
// computer and without any service: with macOS `say` (a German voice, by
// default "Anna"; download a better one under System Settings > Accessibility
// > Spoken Content) or with Piper (`PIPER_MODEL=path/to/de_DE-….onnx`).
// To speak them yourself instead, record one file per line under the same
// names; `bun run voice --list` prints the lines.
//   bun run --filter @urahn/video voice
import { mkdir, rm } from "node:fs/promises";
import path from "node:path";

import { ID, LINES } from "../src/gedcom-oeffnen/script";

const DIR = path.join(import.meta.dir, "../public/voice", ID);
const SAY_VOICE = process.env.SAY_VOICE ?? "Anna";
const { PIPER_MODEL } = process.env;

const run = async (command: string[], input?: string): Promise<void> => {
  const child = Bun.spawn(command, {
    stderr: "inherit",
    stdin: input === undefined ? "ignore" : "pipe",
  });
  if (input !== undefined && child.stdin) {
    await child.stdin.write(input);
    await child.stdin.end();
  }
  if ((await child.exited) !== 0) {
    throw new Error(`${command[0]} failed.`);
  }
};

const speak = async (text: string, wav: string): Promise<void> => {
  if (PIPER_MODEL) {
    await run(["piper", "--model", PIPER_MODEL, "--output_file", wav], text);
    return;
  }
  if (process.platform !== "darwin") {
    throw new Error("Without PIPER_MODEL this needs macOS `say`.");
  }
  const aiff = wav.replace(/\.wav$/u, ".aiff");
  await run(["say", "-v", SAY_VOICE, "-o", aiff, text]);
  await run(["ffmpeg", "-y", "-loglevel", "error", "-i", aiff, wav]);
  await rm(aiff);
};

if (process.argv.includes("--list")) {
  for (const line of LINES) {
    process.stdout.write(
      `${line.id}.wav  (${(line.until - line.at).toFixed(1)} s)\n  ${line.text}\n`
    );
  }
} else {
  await mkdir(DIR, { recursive: true });
  for (const line of LINES) {
    await speak(line.text, path.join(DIR, `${line.id}.wav`));
    process.stdout.write(`${line.id}\n`);
  }
}
