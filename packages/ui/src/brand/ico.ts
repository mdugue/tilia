/** One PNG-encoded picture of an `.ico` file. */
export interface IcoImage {
  png: Uint8Array;
  /** Edge in pixels, at most 256. */
  size: number;
}

const HEADER_BYTES = 6;
const ENTRY_BYTES = 16;
const ICON_TYPE = 1;
const COLOR_PLANES = 1;
const BITS_PER_PIXEL = 32;
/** The directory stores 256 as 0: the field is one byte wide. */
const MAX_EDGE = 256;

/** Packs PNG pictures into an `.ico` (Windows Vista and later read PNG entries). */
export const encodeIco = (images: readonly IcoImage[]): Uint8Array => {
  const directoryBytes = HEADER_BYTES + ENTRY_BYTES * images.length;
  const payloadBytes = images.reduce((sum, { png }) => sum + png.length, 0);
  const bytes = new Uint8Array(directoryBytes + payloadBytes);
  const view = new DataView(bytes.buffer);
  view.setUint16(2, ICON_TYPE, true);
  view.setUint16(4, images.length, true);
  let offset = directoryBytes;
  for (const [index, { png, size }] of images.entries()) {
    if (size > MAX_EDGE) {
      throw new Error(`An .ico picture is at most ${MAX_EDGE}px, got ${size}`);
    }
    const entry = HEADER_BYTES + ENTRY_BYTES * index;
    const edge = size === MAX_EDGE ? 0 : size;
    view.setUint8(entry, edge);
    view.setUint8(entry + 1, edge);
    view.setUint16(entry + 4, COLOR_PLANES, true);
    view.setUint16(entry + 6, BITS_PER_PIXEL, true);
    view.setUint32(entry + 8, png.length, true);
    view.setUint32(entry + 12, offset, true);
    bytes.set(png, offset);
    offset += png.length;
  }
  return bytes;
};

/** One PNG picture of an `.icns` file, by its pixel edge and density. */
export interface IcnsImage {
  png: Uint8Array;
  /** Edge in points; at `scale` 2 the PNG has twice as many pixels. */
  points: number;
  scale: 1 | 2;
}

/** Apple's type codes for PNG entries, by `<points>@<scale>`. */
const ICNS_TYPES: Record<string, string> = {
  "128@1": "ic07",
  "128@2": "ic13",
  "16@1": "icp4",
  "16@2": "ic11",
  "256@1": "ic08",
  "256@2": "ic14",
  "32@1": "icp5",
  "32@2": "ic12",
  "512@1": "ic09",
  "512@2": "ic10",
};
const ICNS_HEADER_BYTES = 8;

const TAG_BYTES = 4;
/** Writes a four-letter ASCII tag such as `icns`. */
const writeTag = (view: DataView, offset: number, tag: string): void => {
  for (let index = 0; index < TAG_BYTES; index += 1) {
    view.setUint8(offset + index, tag.codePointAt(index) ?? 0);
  }
};

/** Packs PNG pictures into an `.icns` for macOS (each entry: type, length, PNG). */
export const encodeIcns = (images: readonly IcnsImage[]): Uint8Array => {
  const total = images.reduce(
    (sum, { png }) => sum + ICNS_HEADER_BYTES + png.length,
    ICNS_HEADER_BYTES
  );
  const bytes = new Uint8Array(total);
  const view = new DataView(bytes.buffer);
  writeTag(view, 0, "icns");
  view.setUint32(4, total);
  let offset = ICNS_HEADER_BYTES;
  for (const { png, points, scale } of images) {
    const type = ICNS_TYPES[`${points}@${scale}`];
    if (!type) {
      throw new Error(`An .icns has no entry for ${points} pt at ${scale}x`);
    }
    writeTag(view, offset, type);
    view.setUint32(offset + 4, ICNS_HEADER_BYTES + png.length);
    bytes.set(png, offset + ICNS_HEADER_BYTES);
    offset += ICNS_HEADER_BYTES + png.length;
  }
  return bytes;
};
