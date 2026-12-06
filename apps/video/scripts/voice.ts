// Speaks the lines of a video into `public/voice/<video>/<lang>/<line>.wav`,
// on this computer and without any service. Three ways, picked by what is set:
//
// - Kokoro (English, Spanish, French, Brazilian Portuguese; open weights
//   under Apache 2.0, the best of the three): `KOKORO_DIR` points to a
//   folder with `kokoro-v1.0.onnx` and `voices-v1.0.bin`
//   (github.com/thewh1teagle/kokoro-onnx, release "model-files-v1.0");
//   needs `uv`. `KOKORO_VOICE` picks the voice (default per language in
//   `KOKORO`; "bf_…" and "bm_…" are British English), `KOKORO_SPEED` the
//   pace (default 1). Names listed in `PRONOUNCE` are spoken as written
//   there (IPA). Kokoro has no German voice.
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
import type { Lang } from "../src/parts/lang";
import type { Line } from "../src/parts/timing";
import { spokenFromArgs } from "../src/videos";

const LANG = langFromArgs(process.argv);
const SPOKEN = spokenFromArgs(process.argv, LANG);
const DIR = path.join(import.meta.dir, "../public/voice", SPOKEN.id, LANG);
/** A line a person speaks in is recorded, not generated. */
const lines = SPOKEN.lines.filter((line) => !line.recorded);
const { KOKORO_DIR, PIPER_MODEL } = process.env;
const SAY_DEFAULT = {
  de: "Anna",
  en: "Samantha",
  es: "Mónica",
  fr: "Amélie",
  pt: "Luciana",
} as const;
const SAY_VOICE = process.env.SAY_VOICE ?? SAY_DEFAULT[LANG];
/** Kokoro's voice and reading per language: a woman's voice in each. */
const KOKORO: Partial<Record<Lang, { voice: string; lang: string }>> = {
  en: { lang: "en-us", voice: "af_heart" },
  es: { lang: "es", voice: "ef_dora" },
  fr: { lang: "fr-fr", voice: "ff_siwis" },
  pt: { lang: "pt-br", voice: "pf_dora" },
};
const KOKORO_VOICE = process.env.KOKORO_VOICE ?? KOKORO[LANG]?.voice;
const KOKORO_SPEED = process.env.KOKORO_SPEED ?? "1";

/**
 * Names Kokoro should say otherwise than it reads them, in IPA. In English
 * "Urahn" is left to Kokoro's own reading (Manuel, 2026-12-04); `URAHN_IPA`
 * tries another one. French reads it as English and Spanish says GEDCOM with
 * a jota, so those are set; the stress of "Urahn" is on the first syllable.
 */
const SAID_AS: Partial<Record<Lang, Record<string, string>>> = {
  es: { GEDCOM: "ɡˈedkom", Urahn: "ˈuɾan" },
  fr: { Urahn: "ˈuʁan" },
  pt: { Urahn: "ˈuɾan" },
};
const PRONOUNCE: Record<string, string> = {
  ...SAID_AS[LANG],
  ...(process.env.URAHN_IPA ? { Urahn: process.env.URAHN_IPA } : {}),
};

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
  const reading = KOKORO[LANG];
  if (!reading || !KOKORO_VOICE) {
    throw new Error(`Kokoro has no voice in ${LANG}; use Piper or say.`);
  }
  const british = LANG === "en" && KOKORO_VOICE.startsWith("b");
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
      british ? "en-gb" : reading.lang,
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
