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
