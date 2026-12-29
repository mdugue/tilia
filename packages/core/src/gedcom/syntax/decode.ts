/* oxlint-disable unicorn/text-encoding-identifier-case -- GedcomEncoding uses the GEDCOM spellings "UTF-8" and "ASCII" */
import { decodeAnsel } from "./ansel.ts";
import type { EncodeGedcomOptions, GedcomEncoding } from "./types.ts";

export interface DecodedGedcom {
  text: string;
  encoding: GedcomEncoding;
  /** Notes about encoding decisions that differ from what the file says. */
  notes: string[];
}

interface Declaration {
  encoding: GedcomEncoding;
  note?: string;
}

/** Encoding reported for text that was never bytes. */
export const TEXT_ENCODING: GedcomEncoding = "UTF-8";

const ASCII_LIMIT = 0x80;
const ZERO_DIGIT = 0x30;
const HEADER_SNIFF_BYTES = 4096;
const UTF8_BOM = [0xef, 0xbb, 0xbf] as const;
const UTF16LE_BOM = [0xff, 0xfe] as const;
const UTF16BE_BOM = [0xfe, 0xff] as const;
const UTF16LE_ZERO = [ZERO_DIGIT, 0] as const;
const UTF16BE_ZERO = [0, ZERO_DIGIT] as const;

/** Byte signatures: BOMs first, then "0" as the first UTF-16 code unit. */
const SIGNATURES: readonly (readonly [readonly number[], GedcomEncoding])[] = [
  [UTF8_BOM, "UTF-8"],
  [UTF16LE_BOM, "UTF-16LE"],
  [UTF16BE_BOM, "UTF-16BE"],
  [UTF16LE_ZERO, "UTF-16LE"],
  [UTF16BE_ZERO, "UTF-16BE"],
];

const DOS_NOTE =
  "DOS code page declared in HEAD.CHAR; decoded as Windows-1252 (ANSI)";

const DECLARATIONS = new Map<string, Declaration>([
  ["UTF8", { encoding: "UTF-8" }],
  ["UNICODE", { encoding: "UTF-16LE" }],
  ["UTF16", { encoding: "UTF-16LE" }],
  ["UTF16LE", { encoding: "UTF-16LE" }],
  ["UTF16BE", { encoding: "UTF-16BE" }],
  ["ANSEL", { encoding: "ANSEL" }],
  ["ASCII", { encoding: "ASCII" }],
  ["ANSI", { encoding: "ANSI" }],
  ["WINDOWS", { encoding: "ANSI" }],
  ["WINDOWS1252", { encoding: "ANSI" }],
  ["CP1252", { encoding: "ANSI" }],
  ["IBMWINDOWS", { encoding: "ANSI" }],
  ["ISO88591", { encoding: "ANSI" }],
  ["LATIN1", { encoding: "ANSI" }],
  ["IBMPC", { encoding: "ANSI", note: DOS_NOTE }],
  ["IBMDOS", { encoding: "ANSI", note: DOS_NOTE }],
  ["MSDOS", { encoding: "ANSI", note: DOS_NOTE }],
  ["CP437", { encoding: "ANSI", note: DOS_NOTE }],
  ["CP850", { encoding: "ANSI", note: DOS_NOTE }],
]);

const TEXT_DECODER_LABELS: Record<Exclude<GedcomEncoding, "ANSEL">, string> = {
  ANSI: "windows-1252",
  ASCII: "utf-8",
  "UTF-16BE": "utf-16be",
  "UTF-16LE": "utf-16le",
  "UTF-8": "utf-8",
};

const SECOND_RECORD = /[\r\n][ \t]*0[ \t]/u;
const CHAR_LINE = /^[ \t]*1[ \t]+CHAR(?:ACTER)?[ \t]+(?<label>[^\r\n]+)/imu;
const MODERN_VERSION_LINE =
  /^[ \t]*1[ \t]+GEDC[ \t]*[\r\n]+[ \t]*2[ \t]+VERS[ \t]+7/imu;
const LABEL_NOISE = /[\s_-]+/gu;

const startsWith = (bytes: Uint8Array, prefix: readonly number[]): boolean =>
  prefix.every((expected, index) => bytes[index] === expected);

const detectSignature = (bytes: Uint8Array): GedcomEncoding | undefined => {
  for (const [prefix, encoding] of SIGNATURES) {
    if (startsWith(bytes, prefix)) {
      return encoding;
    }
  }
  return undefined;
};

/** The HEAD record read as ASCII; other bytes become "?". */
const sniffHeader = (bytes: Uint8Array): string => {
  let header = "";
  for (const byte of bytes.subarray(0, HEADER_SNIFF_BYTES)) {
    header += byte < ASCII_LIMIT ? String.fromCodePoint(byte) : "?";
  }
  const end = header.slice(1).search(SECOND_RECORD);
  return end === -1 ? header : header.slice(0, end + 1);
};

const tryDecodeUtf8 = (bytes: Uint8Array): string | undefined => {
  try {
    return new TextDecoder("utf-8", { fatal: true }).decode(bytes);
  } catch {
    return undefined;
  }
};

const decodeAs = (bytes: Uint8Array, encoding: GedcomEncoding): string =>
  encoding === "ANSEL"
    ? decodeAnsel(bytes)
    : new TextDecoder(TEXT_DECODER_LABELS[encoding]).decode(bytes);

const done = (
  bytes: Uint8Array,
  encoding: GedcomEncoding,
  notes: string[] = []
): DecodedGedcom => ({ encoding, notes, text: decodeAs(bytes, encoding) });

const readDeclaration = (
  header: string,
  notes: string[]
): Declaration | undefined => {
  const label = CHAR_LINE.exec(header)?.groups?.label?.trim();
  if (label === undefined) {
    return undefined;
  }
  const key = label.toUpperCase().replaceAll(LABEL_NOISE, "");
  const declaration = DECLARATIONS.get(key);
  if (!declaration) {
    notes.push(`Unknown HEAD.CHAR "${label}"; encoding guessed from the bytes`);
    return undefined;
  }
  if (declaration.note !== undefined) {
    notes.push(declaration.note);
  }
  return declaration;
};

/** Single-byte declarations (or none): trust the bytes over the label. */
const decodeSingleByte = (
  bytes: Uint8Array,
  declared: GedcomEncoding | undefined,
  notes: string[]
): DecodedGedcom => {
  const hasHighBytes = bytes.some((byte) => byte >= ASCII_LIMIT);
  const utf8Text = tryDecodeUtf8(bytes);
  if (declared === undefined) {
    return utf8Text === undefined
      ? done(bytes, "ANSI", notes)
      : { encoding: "UTF-8", notes, text: utf8Text };
  }
  if (!hasHighBytes) {
    return done(bytes, declared, notes);
  }
  if (utf8Text !== undefined) {
    notes.push(`HEAD.CHAR says ${declared} but the bytes are UTF-8`);
    return { encoding: "UTF-8", notes, text: utf8Text };
  }
  if (declared === "ASCII") {
    notes.push("HEAD.CHAR says ASCII but the file has 8-bit bytes; using ANSI");
    return done(bytes, "ANSI", notes);
  }
  return done(bytes, declared, notes);
};

const UTF16 = new Set<GedcomEncoding>(["UTF-16LE", "UTF-16BE"]);
/** A character beyond ASCII that is not the mark of an unreadable byte. */
const READ_BEYOND_ASCII = /[\u0080-\uFFFC\u{10000}-\u{10FFFF}]/u;

/**
 * Declared UTF-8. Single broken bytes stay marked as unreadable; where not
 * one byte beyond ASCII reads as UTF-8, the label is wrong and not the file.
 */
const decodeDeclaredUtf8 = (
  bytes: Uint8Array,
  notes: string[]
): DecodedGedcom => {
  const decoded = done(bytes, "UTF-8", notes);
  // A file may hold the mark itself, from a program that lost its umlauts.
  const isMislabelled =
    tryDecodeUtf8(bytes) === undefined && !READ_BEYOND_ASCII.test(decoded.text);
  if (!isMislabelled) {
    return decoded;
  }
  notes.push("HEAD.CHAR says UTF-8 but the bytes are not; using ANSI");
  return done(bytes, "ANSI", notes);
};

/** Like `decodeGedcomBytes`, plus notes about the decisions taken. */
export const decodeGedcomBytesDetailed = (bytes: Uint8Array): DecodedGedcom => {
  const signature = detectSignature(bytes);
  if (signature) {
    return done(bytes, signature);
  }
  const header = sniffHeader(bytes);
  if (MODERN_VERSION_LINE.test(header)) {
    return done(bytes, "UTF-8");
  }
  const notes: string[] = [];
  const declared = readDeclaration(header, notes)?.encoding;
  if (declared === "UTF-8") {
    return decodeDeclaredUtf8(bytes, notes);
  }
  if (declared !== undefined && UTF16.has(declared)) {
    // The header was just read byte by byte, so the file is not UTF-16.
    notes.push(`HEAD.CHAR says ${declared} but the file is 8-bit text`);
    return decodeSingleByte(bytes, undefined, notes);
  }
  return decodeSingleByte(bytes, declared, notes);
};

/** Detects the character encoding of a GEDCOM file and decodes it. */
export const decodeGedcomBytes = (
  bytes: Uint8Array
): { text: string; encoding: GedcomEncoding } => {
  const { encoding, text } = decodeGedcomBytesDetailed(bytes);
  return { encoding, text };
};

const BOM_BYTES = Uint8Array.from(UTF8_BOM);

/** Encodes GEDCOM text as UTF-8, by default with a byte order mark. */
export const encodeGedcom = (
  text: string,
  options: EncodeGedcomOptions = {}
): Uint8Array => {
  const body = new TextEncoder().encode(text);
  if (options.bom === false) {
    return body;
  }
  const out = new Uint8Array(BOM_BYTES.length + body.length);
  out.set(BOM_BYTES, 0);
  out.set(body, BOM_BYTES.length);
  return out;
};
