// Speaks the lines of a video into `public/voice/<video>/<lang>/<line>.wav`
// on this computer. Four ways, picked by what is set:
//
// - Kokoro (English, and Spanish, French, Brazilian Portuguese where Azure
//   is not set; open weights under Apache 2.0): `KOKORO_DIR` points to a
//   folder with `kokoro-v1.0.onnx` and `voices-v1.0.bin`
//   (github.com/thewh1teagle/kokoro-onnx, release "model-files-v1.0");
//   needs `uv`. `KOKORO_VOICE` picks the voice (default per language in
//   `KOKORO`; "bf_…" and "bm_…" are British English), `KOKORO_SPEED` the
//   pace (default 1). Names listed in `PRONOUNCE` are spoken as written
//   there (IPA). Kokoro has no German voice.
// - Azure Speech (German, Spanish, French, Brazilian Portuguese; an online
//   service, fine for videos since nothing of a family tree goes there):
//   `AZURE_SPEECH_KEY` and `AZURE_SPEECH_REGION` (the endpoint is built
//   from the region). Voices per language in `AZURE`, chosen by Manuel on
//   2026-12-07; `AZURE_VOICE` tries another. An HD voice reads the text as
//   it is (it read "Urahn" best); a standard one gets the names in
//   `PRONOUNCE` as phonemes and `ENGLISH_NAMES` read as English.
// - Piper: `PIPER_MODEL=path/to/<voice>.onnx`.
// - macOS `say`: `SAY_VOICE` (default "Samantha" in English, "Anna" in
//   German); a Premium voice from System Settings > Accessibility > Spoken
//   Content sounds far better.
//
// To speak them yourself instead, record one file per line under the same
// names; `bun run voice --list` prints the lines and the time each one has.
//   bun run --filter @urahn/video voice --video <id> [--lang de] [--list]
//     [--only open,path]
import { copyFile, mkdir, rm } from "node:fs/promises";
import path from "node:path";

import { langFromArgs } from "../src/parts/lang";
import type { Lang } from "../src/parts/lang";
import type { Line } from "../src/parts/timing";
import { spokenFromArgs } from "../src/videos";

const LANG = langFromArgs(process.argv);
const SPOKEN = spokenFromArgs(process.argv, LANG);
const DIR = path.join(import.meta.dir, "../public/voice", SPOKEN.id, LANG);
/** `--only open,path` speaks just these lines again and keeps the others. */
const ONLY = process.argv.includes("--only")
  ? (process.argv[process.argv.indexOf("--only") + 1] ?? "").split(",")
  : undefined;
/** A line a person speaks in is recorded, not generated. */
const lines = SPOKEN.lines.filter(
  (line) =>
    !line.recorded &&
    (!ONLY || ONLY.some((name) => line.id.endsWith(`-${name}`)))
);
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
/** Azure's voice per language; an HD voice ("DragonHD") gets no marks. */
const AZURE: Partial<Record<Lang, { voice: string; lang: string }>> = {
  de: { lang: "de-DE", voice: "de-DE-Seraphina:DragonHDLatestNeural" },
  es: { lang: "es-ES", voice: "es-ES-Ximena:DragonHDLatestNeural" },
  fr: { lang: "fr-FR", voice: "fr-FR-VivienneMultilingualNeural" },
  // Thalita HD sounded harsh to Manuel.
  pt: { lang: "pt-BR", voice: "pt-BR-ThalitaMultilingualNeural" },
};
/** Names of English programs, read as English by a standard Azure voice. */
const ENGLISH_NAMES = ["Ancestry", "FamilySearch", "MyHeritage", "RootsMagic"];
const { AZURE_SPEECH_KEY, AZURE_SPEECH_REGION } = process.env;
const AZURE_VOICE = process.env.AZURE_VOICE ?? AZURE[LANG]?.voice;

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

const XML_ESCAPES: Record<string, string> = {
  '"': "&quot;",
  "&": "&amp;",
  "'": "&apos;",
  "<": "&lt;",
  ">": "&gt;",
};
const escapeXml = (text: string): string =>
  text.replaceAll(/["&'<>]/gu, (char) => XML_ESCAPES[char] ?? char);

const phoneme = (ipa: string, text: string): string =>
  `<phoneme alphabet="ipa" ph="${escapeXml(ipa)}">${escapeXml(text)}</phoneme>`;

/**
 * The words of a line in SSML: `ENGLISH_NAMES` in English, and for a
 * standard voice the names of `PRONOUNCE` as phonemes (an HD voice reads
 * "Urahn" best on its own).
 */
const ssmlWords = (line: Line, plain: boolean): string => {
  if (line.ipa) {
    return phoneme(line.ipa, line.text);
  }
  const names = [...(plain ? [] : Object.keys(PRONOUNCE)), ...ENGLISH_NAMES];
  if (names.length === 0) {
    return escapeXml(line.text);
  }
  const pattern = new RegExp(`\\b(${names.join("|")})\\b`, "gu");
  return line.text
    .split(pattern)
    .map((part) => {
      const ipa = PRONOUNCE[part];
      if (ipa) {
        return phoneme(ipa, part);
      }
      if (ENGLISH_NAMES.includes(part)) {
        return `<lang xml:lang="en-US">${escapeXml(part)}</lang>`;
      }
      return escapeXml(part);
    })
    .join("");
};

/**
 * The closing (the name, then the claim) is the same in every video of a
 * language, and an HD voice says it differently on every run, once cutting
 * "Urahn" down to "Ur". So it is spoken once (`speakClosing`), kept in
 * `public/voice/closing` after a listen, and copied into each video; delete
 * it there for a new take.
 */
const CLOSING_LINE = /-(?<kind>brand|claim)$/u;
const closingFile = (line: Line): string | undefined => {
  const kind = CLOSING_LINE.exec(line.id)?.groups?.kind;
  return kind
    ? path.join(import.meta.dir, "../public/voice/closing", LANG, `${kind}.wav`)
    : undefined;
};

/** No silence around a line: the video places it. */
const AZURE_TRIM =
  '<mstts:silence type="Leading-exact" value="0ms"/><mstts:silence type="Tailing-exact" value="0ms"/>';
const AZURE_FORMAT = "riff-48khz-16bit-mono-pcm";
/** Bytes of sound per second in `AZURE_FORMAT`. */
const AZURE_BYTES_PER_S = 48_000 * 2;
const WAV_HEADER_BYTES = 44;
/** How much faster than its own pace a line may be said to fit its slot. */
const AZURE_MAX_HASTE = 0.25;
const AZURE_TRIES = 5;
const AZURE_WAIT_MS = 4000;

/** Below this a sample counts as silence (about -40 dB). */
const QUIET = 330;
/** What is kept after the last sound, so a word ends softly. */
const TAIL_S = 0.08;

/**
 * Cuts the silence after the last sound: an HD voice ignores the SSML that
 * asks for none and leaves up to a second, which would count against a slot.
 */
const trimTail = (sound: ArrayBuffer): ArrayBuffer => {
  const samples = new Int16Array(sound, WAV_HEADER_BYTES);
  let last = samples.length - 1;
  while (last > 0 && Math.abs(samples[last] ?? 0) < QUIET) {
    last -= 1;
  }
  const keep = Math.min(
    samples.length,
    last + 1 + Math.round(TAIL_S * (AZURE_BYTES_PER_S / 2))
  );
  const bytes = WAV_HEADER_BYTES + keep * 2;
  const trimmed = sound.slice(0, bytes);
  const header = new DataView(trimmed);
  header.setUint32(4, bytes - 8, true);
  header.setUint32(WAV_HEADER_BYTES - 4, keep * 2, true);
  return trimmed;
};

/** A WAV of `AZURE_FORMAT` holding these samples. */
const wavOf = (header: ArrayBuffer, samples: Int16Array): ArrayBuffer => {
  const bytes = WAV_HEADER_BYTES + samples.length * 2;
  const out = new ArrayBuffer(bytes);
  new Uint8Array(out).set(new Uint8Array(header, 0, WAV_HEADER_BYTES));
  new Int16Array(out, WAV_HEADER_BYTES).set(samples);
  const view = new DataView(out);
  view.setUint32(4, bytes - 8, true);
  view.setUint32(WAV_HEADER_BYTES - 4, samples.length * 2, true);
  return out;
};

const azureSpeak = async (
  key: string,
  region: string,
  ssml: string,
  id: string
): Promise<ArrayBuffer> => {
  const url = `https://${region}.tts.speech.microsoft.com/cognitiveservices/v1`;
  for (let attempt = 1; ; attempt += 1) {
    const response = await fetch(url, {
      body: ssml,
      headers: {
        "Content-Type": "application/ssml+xml",
        "Ocp-Apim-Subscription-Key": key,
        "User-Agent": "urahn-video",
        "X-Microsoft-OutputFormat": AZURE_FORMAT,
      },
      method: "POST",
    });
    if (response.ok) {
      return await response.arrayBuffer();
    }
    const busy = response.status === 429 || response.status >= 500;
    if (!busy || attempt >= AZURE_TRIES) {
      throw new Error(`Azure answered ${response.status} for "${id}".`);
    }
    await Bun.sleep(AZURE_WAIT_MS * attempt);
  }
};

const SAMPLES_PER_S = AZURE_BYTES_PER_S / 2;
/** "Urahn" said whole lasts at least this long; a shorter take is cut off. */
const NAME_MIN_S = 0.5;
/** A gap this long inside the name makes it "Ur … ahn", which sounds staged. */
const NAME_GAP_S = 0.07;
/** The pause after the name that the closing is split at. */
const BREATH_S = 0.25;
/** The name a little under the claim, so it does not shout. */
const NAME_GAIN = 0.63;
const CLOSING_TAKES = 12;

/** Where the first pause after `from` (where the voice sets in) starts and ends, in samples. */
const pauseAfter = (
  samples: Int16Array,
  from: number
): { start: number; end: number } | undefined => {
  const breath = Math.round(BREATH_S * SAMPLES_PER_S);
  let quiet = 0;
  for (let index = from; index < samples.length; index += 1) {
    quiet = Math.abs(samples[index] ?? 0) < QUIET ? quiet + 1 : 0;
    if (quiet === breath) {
      let end = index;
      while (end < samples.length && Math.abs(samples[end] ?? 0) < QUIET) {
        end += 1;
      }
      return end < samples.length ? { end, start: index - breath } : undefined;
    }
  }
  return undefined;
};

/** The longest run of quiet samples between two places. */
const longestQuiet = (
  samples: Int16Array,
  from: number,
  to: number
): number => {
  let longest = 0;
  let quiet = 0;
  for (let index = from; index < to; index += 1) {
    quiet = Math.abs(samples[index] ?? 0) < QUIET ? quiet + 1 : 0;
    longest = Math.max(longest, quiet);
  }
  return longest;
};

/**
 * The closing, said as one sentence ("Urahn. Familienforschung, die bei dir
 * bleibt.") so the name sounds like the start of a thought and not like a
 * shout, then split at the pause: the name for the hit, a little quieter,
 * the claim for the next bar, at the voice's own pace. Takes where the name
 * comes out cut off or broken in two are said again.
 */
const speakClosing = async (
  key: string,
  region: string,
  wrap: (words: string) => string,
  brand: Line,
  claim: Line
): Promise<void> => {
  const name = Math.round(NAME_MIN_S * SAMPLES_PER_S);
  const gap = Math.round(NAME_GAP_S * SAMPLES_PER_S);
  const tail = Math.round(TAIL_S * SAMPLES_PER_S);
  for (let take = 1; take <= CLOSING_TAKES; take += 1) {
    const sound = trimTail(
      await azureSpeak(
        key,
        region,
        wrap(`${escapeXml(brand.text)} ${escapeXml(claim.text)}`),
        brand.id
      )
    );
    const samples = new Int16Array(sound, WAV_HEADER_BYTES);
    const onset = samples.findIndex((sample) => Math.abs(sample) >= QUIET);
    const pause = onset === -1 ? undefined : pauseAfter(samples, onset);
    const whole =
      pause !== undefined &&
      pause.start - onset >= name &&
      longestQuiet(samples, onset, pause.start) < gap;
    if (pause && whole) {
      const said = samples
        .slice(0, pause.start + tail)
        .map((sample) => Math.round(sample * NAME_GAIN));
      const rest = samples.slice(Math.max(pause.start, pause.end - tail));
      for (const [line, part] of [
        [brand, said],
        [claim, rest],
      ] as const) {
        const file = closingFile(line);
        if (file) {
          await mkdir(path.dirname(file), { recursive: true });
          await Bun.write(file, wavOf(sound, part));
        }
      }
      return;
    }
  }
  throw new Error(
    "Every take of the closing cut the name short or broke it; try again."
  );
};

/**
 * Says each line at its own pace, and where that is longer than its slot,
 * again a little faster (at most `AZURE_MAX_HASTE`); a line that still does
 * not fit is named, and its words want shortening.
 */
const withAzure = async (key: string, region: string): Promise<void> => {
  if (!AZURE_VOICE) {
    throw new Error(`No Azure voice set for ${LANG}; set AZURE_VOICE.`);
  }
  const lang = AZURE[LANG]?.lang ?? LANG;
  const plain = AZURE_VOICE.includes("DragonHD");
  const tooLong: string[] = [];
  const wrap = (words: string, rate = 0): string =>
    `<speak version="1.0" xmlns="http://www.w3.org/2001/10/synthesis" xmlns:mstts="https://www.w3.org/2001/mstts" xml:lang="${lang}"><voice name="${AZURE_VOICE}">${AZURE_TRIM}<lang xml:lang="${lang}"><prosody rate="${rate}%">${words}</prosody></lang></voice></speak>`;
  const brand = lines.find((line) => line.id.endsWith("-brand"));
  const claim = lines.find((line) => line.id.endsWith("-claim"));
  const kept = brand ? closingFile(brand) : undefined;
  if (brand && claim && kept && !(await Bun.file(kept).exists())) {
    await speakClosing(key, region, wrap, brand, claim);
  }
  for (const line of lines) {
    const closing = closingFile(line);
    if (closing && (await Bun.file(closing).exists())) {
      await copyFile(closing, fileOf(line));
      continue;
    }
    const slot = line.until - line.at;
    let speed = line.speed ?? 1;
    let sound = new ArrayBuffer(0);
    let seconds = 0;
    for (const _ of [1, 2, 3]) {
      const rate = Math.round((speed - 1) * 100);
      sound = trimTail(
        await azureSpeak(
          key,
          region,
          wrap(ssmlWords(line, plain), rate),
          line.id
        )
      );
      seconds = (sound.byteLength - WAV_HEADER_BYTES) / AZURE_BYTES_PER_S;
      const limit = (line.speed ?? 1) * (1 + AZURE_MAX_HASTE);
      if (seconds <= slot || speed >= limit) {
        break;
      }
      speed = Math.min(limit, speed * (seconds / slot) * 1.02);
    }
    await Bun.write(fileOf(line), sound);
    if (closing) {
      await mkdir(path.dirname(closing), { recursive: true });
      await copyFile(fileOf(line), closing);
    }
    if (seconds > slot) {
      tooLong.push(
        `${line.id}: ${seconds.toFixed(1)} s of ${slot.toFixed(1)} s`
      );
    }
  }
  if (tooLong.length > 0) {
    process.stdout.write(
      `Too long even when hurried:\n  ${tooLong.join("\n  ")}\n`
    );
  }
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
  if (AZURE_SPEECH_KEY && AZURE_SPEECH_REGION && AZURE[LANG]) {
    await withAzure(AZURE_SPEECH_KEY, AZURE_SPEECH_REGION);
  } else if (KOKORO_DIR) {
    await withKokoro(KOKORO_DIR);
  } else if (PIPER_MODEL) {
    await withPiper(PIPER_MODEL);
  } else {
    await withSay();
  }
  process.stdout.write(`Spoke ${lines.length} lines into ${DIR}\n`);
}
