import { describe, expect, test } from "bun:test";

import { detectVideoCodec } from "../codec";

const ascii = (text: string): number[] => [...new TextEncoder().encode(text)];

const zeros = (length: number): number[] => Array.from({ length }, () => 0);

const uint32 = (value: number): number[] => [
  Math.floor(value / 0x1_00_00_00) % 0x1_00,
  Math.floor(value / 0x1_00_00) % 0x1_00,
  Math.floor(value / 0x1_00) % 0x1_00,
  value % 0x1_00,
];

/** One ISO BMFF box: size, type, payload. */
const box = (type: string, ...payload: number[][]): number[] => {
  const body = payload.flat();
  return [...uint32(body.length + 8), ...ascii(type), ...body];
};

/** The same box with a 64-bit size field. */
const largeBox = (type: string, ...payload: number[][]): number[] => {
  const body = payload.flat();
  return [
    ...uint32(1),
    ...ascii(type),
    ...uint32(0),
    ...uint32(body.length + 16),
    ...body,
  ];
};

const stsd = (...formats: string[]): number[] =>
  box(
    "stsd",
    uint32(0),
    uint32(formats.length),
    ...formats.map((format) => box(format, zeros(16)))
  );

const track = (...formats: string[]): number[] =>
  box("trak", box("mdia", box("minf", box("stbl", stsd(...formats)))));

const movie = (...tracks: number[][]): Uint8Array =>
  new Uint8Array([
    ...box("ftyp", ascii("qt  "), uint32(0)),
    ...box("mdat", [1, 2, 3, 4, 5]),
    ...box("moov", box("mvhd", zeros(20)), ...tracks),
  ]);

describe("detectVideoCodec", () => {
  test("recognises HEVC and H.264 sample entries", () => {
    expect(detectVideoCodec(movie(track("hvc1")))).toBe("hevc");
    expect(detectVideoCodec(movie(track("hev1")))).toBe("hevc");
    expect(detectVideoCodec(movie(track("dvh1")))).toBe("hevc");
    expect(detectVideoCodec(movie(track("avc1")))).toBe("h264");
    expect(detectVideoCodec(movie(track("av01")))).toBe("av1");
    expect(detectVideoCodec(movie(track("vp09")))).toBe("vp9");
    expect(detectVideoCodec(movie(track("apch")))).toBe("prores");
  });

  test("skips the audio track and reads the video track", () => {
    expect(detectVideoCodec(movie(track("mp4a"), track("hvc1")))).toBe("hevc");
    expect(detectVideoCodec(movie(track("mp4a")))).toBeNull();
  });

  test("handles 64-bit box sizes and a box that runs to the end", () => {
    const large = new Uint8Array([
      ...box("ftyp", ascii("isom")),
      ...largeBox("moov", track("avc1")),
    ]);
    expect(detectVideoCodec(large)).toBe("h264");
    const moov = box("moov", track("hvc1"));
    const toEnd = new Uint8Array([...uint32(0), ...moov.slice(4)]);
    expect(detectVideoCodec(toEnd)).toBe("hevc");
  });

  test("reads a view into a larger buffer", () => {
    const bytes = movie(track("hvc1"));
    const padded = new Uint8Array(bytes.length + 7);
    padded.set(bytes, 7);
    expect(detectVideoCodec(padded.subarray(7))).toBe("hevc");
  });

  test("returns null for other containers and broken files", () => {
    expect(detectVideoCodec(new Uint8Array())).toBeNull();
    expect(
      detectVideoCodec(new Uint8Array([0x1a, 0x45, 0xdf, 0xa3]))
    ).toBeNull();
    expect(
      detectVideoCodec(new Uint8Array(ascii("RIFF....AVI LIST")))
    ).toBeNull();
    const truncated = movie(track("hvc1")).subarray(0, 40);
    expect(detectVideoCodec(truncated)).toBeNull();
    // A box claiming to be larger than the file must not be followed.
    const lying = new Uint8Array([...uint32(9999), ...ascii("moov"), 0, 0]);
    expect(detectVideoCodec(lying)).toBeNull();
  });
});
