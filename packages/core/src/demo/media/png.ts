import { zlibSync } from "fflate";

/*
 * A minimal PNG writer (8-bit palette images) and a tiny raster canvas with
 * a 5x7 bitmap font. Enough to produce real raster files — index cards of
 * register entries — without any platform API.
 */

const SIGNATURE = [0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a];
const CRC_POLYNOMIAL = 0xed_b8_83_20;
const BYTE_VALUES = 256;
const BITS_PER_BYTE = 8;

const CRC_TABLE: number[] = [];
for (let value = 0; value < BYTE_VALUES; value += 1) {
  let crc = value;
  for (let bit = 0; bit < BITS_PER_BYTE; bit += 1) {
    crc = crc & 1 ? CRC_POLYNOMIAL ^ (crc >>> 1) : crc >>> 1;
  }
  CRC_TABLE.push(crc >>> 0);
}

/** CRC-32 as used by PNG chunks (and zip). */
export const crc32 = (bytes: Uint8Array): number => {
  let crc = 0xff_ff_ff_ff;
  for (const byte of bytes) {
    crc = (CRC_TABLE[(crc ^ byte) & 0xff] ?? 0) ^ (crc >>> 8);
  }
  return (crc ^ 0xff_ff_ff_ff) >>> 0;
};

const uint32 = (value: number): number[] => [
  (value >>> 24) & 0xff,
  (value >>> 16) & 0xff,
  (value >>> 8) & 0xff,
  value & 0xff,
];

const chunk = (type: string, data: Uint8Array): Uint8Array => {
  const body = new Uint8Array(type.length + data.length);
  for (let index = 0; index < type.length; index += 1) {
    body[index] = type.codePointAt(index) ?? 0;
  }
  body.set(data, type.length);
  return new Uint8Array([
    ...uint32(data.length),
    ...body,
    ...uint32(crc32(body)),
  ]);
};

export interface Canvas {
  width: number;
  height: number;
  /** One palette index per pixel, row by row. */
  pixels: Uint8Array;
}

export type Rgb = readonly [number, number, number];

export const createCanvas = (
  width: number,
  height: number,
  fill = 0
): Canvas => ({
  height,
  pixels: new Uint8Array(width * height).fill(fill),
  width,
});

export const fillRect = (
  canvas: Canvas,
  rect: { x: number; y: number; width: number; height: number },
  colour: number
): void => {
  const right = Math.min(canvas.width, rect.x + rect.width);
  const bottom = Math.min(canvas.height, rect.y + rect.height);
  for (let y = Math.max(0, rect.y); y < bottom; y += 1) {
    canvas.pixels.fill(
      colour,
      y * canvas.width + Math.max(0, rect.x),
      y * canvas.width + right
    );
  }
};

const COLOUR_TYPE_PALETTE = 3;
const BIT_DEPTH = 8;
const COMPRESSION_LEVEL = 9;

/** Encodes the canvas as a PNG with the given palette. */
export const encodePng = (
  canvas: Canvas,
  palette: readonly Rgb[]
): Uint8Array => {
  const { height, pixels, width } = canvas;
  const raw = new Uint8Array((width + 1) * height);
  for (let y = 0; y < height; y += 1) {
    // Filter type 0 (none) in front of every scanline.
    raw.set(pixels.subarray(y * width, (y + 1) * width), y * (width + 1) + 1);
  }
  const header = new Uint8Array([
    ...uint32(width),
    ...uint32(height),
    BIT_DEPTH,
    COLOUR_TYPE_PALETTE,
    0,
    0,
    0,
  ]);
  const parts = [
    new Uint8Array(SIGNATURE),
    chunk("IHDR", header),
    chunk("PLTE", new Uint8Array(palette.flat())),
    chunk("IDAT", zlibSync(raw, { level: COMPRESSION_LEVEL })),
    chunk("IEND", new Uint8Array(0)),
  ];
  let size = 0;
  for (const part of parts) {
    size += part.length;
  }
  const out = new Uint8Array(size);
  let offset = 0;
  for (const part of parts) {
    out.set(part, offset);
    offset += part.length;
  }
  return out;
};

/** A canvas shrunk by an integer factor; any ink in a block wins. */
export const shrink = (canvas: Canvas, factor: number, ink: number): Canvas => {
  const small = createCanvas(
    Math.floor(canvas.width / factor),
    Math.floor(canvas.height / factor)
  );
  for (let y = 0; y < small.height; y += 1) {
    for (let x = 0; x < small.width; x += 1) {
      let colour = canvas.pixels[y * factor * canvas.width + x * factor] ?? 0;
      for (let dy = 0; dy < factor; dy += 1) {
        const row = (y * factor + dy) * canvas.width + x * factor;
        if (canvas.pixels.subarray(row, row + factor).includes(ink)) {
          colour = ink;
        }
      }
      small.pixels[y * small.width + x] = colour;
    }
  }
  return small;
};

// --- 5x7 bitmap font -------------------------------------------------------------

const GLYPH_WIDTH = 5;
const GLYPH_HEIGHT = 7;
const GLYPH_ADVANCE = 6;

/** Rows from top to bottom, 5 bits each (most significant bit left). */
const GLYPHS: Record<string, readonly number[]> = {
  "(": [2, 4, 8, 8, 8, 4, 2],
  ")": [8, 4, 2, 2, 2, 4, 8],
  "*": [0, 4, 21, 14, 21, 4, 0],
  "+": [0, 4, 4, 31, 4, 4, 0],
  ",": [0, 0, 0, 0, 12, 4, 8],
  "-": [0, 0, 0, 31, 0, 0, 0],
  ".": [0, 0, 0, 0, 0, 12, 12],
  "/": [1, 1, 2, 4, 8, 16, 16],
  "0": [14, 17, 19, 21, 25, 17, 14],
  "1": [4, 12, 4, 4, 4, 4, 14],
  "2": [14, 17, 1, 2, 4, 8, 31],
  "3": [31, 2, 4, 2, 1, 17, 14],
  "4": [2, 6, 10, 18, 31, 2, 2],
  "5": [31, 16, 30, 1, 1, 17, 14],
  "6": [6, 8, 16, 30, 17, 17, 14],
  "7": [31, 1, 2, 4, 8, 8, 8],
  "8": [14, 17, 17, 14, 17, 17, 14],
  "9": [14, 17, 17, 15, 1, 2, 12],
  ":": [0, 12, 12, 0, 12, 12, 0],
  A: [14, 17, 17, 31, 17, 17, 17],
  B: [30, 17, 17, 30, 17, 17, 30],
  C: [14, 17, 16, 16, 16, 17, 14],
  D: [30, 17, 17, 17, 17, 17, 30],
  E: [31, 16, 16, 30, 16, 16, 31],
  F: [31, 16, 16, 30, 16, 16, 16],
  G: [14, 17, 16, 23, 17, 17, 15],
  H: [17, 17, 17, 31, 17, 17, 17],
  I: [14, 4, 4, 4, 4, 4, 14],
  J: [7, 2, 2, 2, 2, 18, 12],
  K: [17, 18, 20, 24, 20, 18, 17],
  L: [16, 16, 16, 16, 16, 16, 31],
  M: [17, 27, 21, 21, 17, 17, 17],
  N: [17, 25, 21, 19, 17, 17, 17],
  O: [14, 17, 17, 17, 17, 17, 14],
  P: [30, 17, 17, 30, 16, 16, 16],
  Q: [14, 17, 17, 17, 21, 18, 13],
  R: [30, 17, 17, 30, 20, 18, 17],
  S: [15, 16, 16, 14, 1, 1, 30],
  T: [31, 4, 4, 4, 4, 4, 4],
  U: [17, 17, 17, 17, 17, 17, 14],
  V: [17, 17, 17, 17, 17, 10, 4],
  W: [17, 17, 17, 21, 21, 21, 10],
  X: [17, 17, 10, 4, 10, 17, 17],
  Y: [17, 17, 10, 4, 4, 4, 4],
  Z: [31, 1, 2, 4, 8, 16, 31],
};

const TRANSLITERATIONS: readonly (readonly [string, string])[] = [
  ["Ä", "AE"],
  ["Ö", "OE"],
  ["Ü", "UE"],
  ["ß", "SS"],
  ["»", ""],
  ["«", ""],
  ["„", ""],
  ["“", ""],
  ["†", "+"],
  ["–", "-"],
  [";", ","],
];
const DIACRITICS = /\p{M}/gu;

/** The text as the font can draw it: upper case ASCII. */
export const toCardText = (text: string): string => {
  let result = text.toUpperCase();
  for (const [from, to] of TRANSLITERATIONS) {
    result = result.replaceAll(from, to);
  }
  return result.normalize("NFD").replaceAll(DIACRITICS, "");
};

/** Draws one line of card text; unknown characters stay blank. */
export const drawText = (
  canvas: Canvas,
  text: string,
  origin: { x: number; y: number },
  scale: number,
  colour: number
): void => {
  for (let index = 0; index < text.length; index += 1) {
    const glyph = GLYPHS[text.charAt(index)];
    for (const [row, bits] of (glyph ?? []).entries()) {
      for (let column = 0; column < GLYPH_WIDTH; column += 1) {
        if (bits & (1 << (GLYPH_WIDTH - 1 - column))) {
          fillRect(
            canvas,
            {
              height: scale,
              width: scale,
              x: origin.x + (index * GLYPH_ADVANCE + column) * scale,
              y: origin.y + row * scale,
            },
            colour
          );
        }
      }
    }
  }
};

export const GLYPH_METRICS = {
  advance: GLYPH_ADVANCE,
  height: GLYPH_HEIGHT,
} as const;
