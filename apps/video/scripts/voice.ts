// Speaks the lines of a video into `public/voice/<video>/<lang>/<line>.wav`,
// on this computer and without any service. Three ways, picked by what is set:
//
// - Kokoro (English, open weights under Apache 2.0, the best of the three):
//   `KOKORO_DIR` points to a folder with `kokoro-v1.0.onnx` and
//   `voices-v1.0.bin` (github.com/thewh1teagle/kokoro-onnx, release
//   "model-files-v1.0"); needs `uv`. `KOKORO_VOICE` picks the voice
//   (default "af_heart"; "bf_…" and "bm_…" are British), `KOKORO_SPEED`
//   the pace (default 1). Names listed in `PRONOUNCE` are spoken as
//   written there (IPA).
// - Piper: `PIPER_MODEL=path/to/<voice>.onnx`.
// - macOS `say`: `SAY_VOICE` (default "Samantha" in English, "Anna" in
//   German); a Premium voice from System Settings > Accessibility > Spoken
//   Content sounds far better.
//
// To speak them yourself instead, record one file per line under the same
// names; `bun run voice --list` prints the lines and the time each one has.
//   bun run --filter @urahn/video voice --video <id> [--lang de] [--list]
import { mkdir, rm } from "node:fs/promises";
import path from "node:path";

import { langFromArgs } from "../src/parts/lang";
import type { Line } from "../src/parts/timing";
import { spokenFromArgs } from "../src/videos";

const LANG = langFromArgs(process.argv);
const SPOKEN = spokenFromArgs(process.argv, LANG);
const DIR = path.join(import.meta.dir, "../public/voice", SPOKEN.id, LANG);
/** A line a person speaks in is recorded, not generated. */
const lines = SPOKEN.lines.filter((line) => !line.recorded);
const { KOKORO_DIR, PIPER_MODEL } = process.env;
const SAY_DEFAULT = { de: "Anna", en: "Samantha" } as const;
const SAY_VOICE = process.env.SAY_VOICE ?? SAY_DEFAULT[LANG];
const KOKORO_VOICE = process.env.KOKORO_VOICE ?? "af_heart";
const KOKORO_SPEED = process.env.KOKORO_SPEED ?? "1";

/**
 * Names Kokoro should say otherwise than it reads them, in IPA. "Urahn" is
 * left to Kokoro's own reading (Manuel, 2026-12-04); `URAHN_IPA` tries
 * another one.
 */
const PRONOUNCE: Record<string, string> = process.env.URAHN_IPA
  ? { Urahn: process.env.URAHN_IPA }
  : {};

const fileOf = (line: Line): string => path.join(DIR, `${line.id}.wav`);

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

const withKokoro = async (folder: string): Promise<void> => {
  if (LANG !== "en") {
    throw new Error("Kokoro speaks English only; use Piper or say.");
  }
  await run(
    [
      "uv",
      "run",
      "--quiet",
      "--with",
      "kokoro-onnx",
      "--with",
      "soundfile",
      "python",
      path.join(import.meta.dir, "kokoro.py"),
      folder,
      KOKORO_VOICE,
      KOKORO_VOICE.startsWith("b") ? "en-gb" : "en-us",
      KOKORO_SPEED,
    ],
    JSON.stringify({
      lines: lines.map((line) => ({
        out: fileOf(line),
        speed: line.speed ?? 1,
        text: line.text,
        ...(line.ipa ? { ipa: line.ipa } : {}),
      })),
      say: PRONOUNCE,
    })
  );
};

const withPiper = async (model: string): Promise<void> => {
  for (const line of lines) {
    await run(
      ["piper", "--model", model, "--output_file", fileOf(line)],
      line.text
    );
  }
};

const withSay = async (): Promise<void> => {
  if (process.platform !== "darwin") {
    throw new Error("Set KOKORO_DIR or PIPER_MODEL, or run this on a Mac.");
  }
  for (const line of lines) {
    const wav = fileOf(line);
    const aiff = wav.replace(/\.wav$/u, ".aiff");
    await run(["say", "-v", SAY_VOICE, "-o", aiff, line.text]);
    await run(["ffmpeg", "-y", "-loglevel", "error", "-i", aiff, wav]);
    await rm(aiff);
  }
};

if (process.argv.includes("--list")) {
  for (const line of SPOKEN.lines) {
    const who = line.recorded ? ", spoken in by a person" : "";
    process.stdout.write(
      `${line.id}.wav  (${(line.until - line.at).toFixed(1)} s${who})\n  ${line.text}\n`
    );
  }
} else {
  await mkdir(DIR, { recursive: true });
  if (KOKORO_DIR) {
    await withKokoro(KOKORO_DIR);
  } else if (PIPER_MODEL) {
    await withPiper(PIPER_MODEL);
  } else {
    await withSay();
  }
  process.stdout.write(`Spoke ${lines.length} lines into ${DIR}\n`);
}
