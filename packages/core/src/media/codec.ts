/**
 * Finds the video codec of an MP4/MOV file by reading the sample entries
 * (`moov › trak › mdia › minf › stbl › stsd`). Pure and synchronous; knows
 * nothing about other containers (`null` for MKV, AVI, WebM, …).
 */

export type VideoCodec =
  | "h264"
  | "hevc"
  | "av1"
  | "vp9"
  | "mpeg4"
  | "prores"
  | "mjpeg";

const CODEC_BY_SAMPLE_ENTRY: Readonly<Record<string, VideoCodec>> = {
  ap4h: "prores",
  ap4x: "prores",
  apch: "prores",
  apcn: "prores",
  apco: "prores",
  apcs: "prores",
  av01: "av1",
  avc1: "h264",
  avc3: "h264",
  dvh1: "hevc",
  dvhe: "hevc",
  hev1: "hevc",
  hvc1: "hevc",
  jpeg: "mjpeg",
  mjpa: "mjpeg",
  mp4v: "mpeg4",
  vp09: "vp9",
};

const CONTAINERS = new Set(["moov", "trak", "mdia", "minf", "stbl"]);
const HEADER_SIZE = 8;
const LARGE_HEADER_SIZE = 16;
const FOURCC_LENGTH = 4;
const SIZE_IS_64_BIT = 1;
const SIZE_TO_END = 0;
const UINT32_RANGE = 0x1_00_00_00_00;
/** `stsd` payload: version/flags (4) and entry count (4). */
const STSD_PREAMBLE = 8;
const MAX_DEPTH = 8;

interface Box {
  type: string;
  /** Payload range inside the file. */
  start: number;
  end: number;
}

const fourcc = (bytes: Uint8Array, offset: number): string =>
  String.fromCodePoint(...bytes.subarray(offset, offset + FOURCC_LENGTH));

const readBox = (view: DataView, offset: number, limit: number): Box | null => {
  if (offset + HEADER_SIZE > limit) {
    return null;
  }
  const bytes = new Uint8Array(view.buffer, view.byteOffset, view.byteLength);
  const declared = view.getUint32(offset);
  let header = HEADER_SIZE;
  let size = declared;
  if (declared === SIZE_IS_64_BIT) {
    if (offset + LARGE_HEADER_SIZE > limit) {
      return null;
    }
    header = LARGE_HEADER_SIZE;
    size =
      view.getUint32(offset + HEADER_SIZE) * UINT32_RANGE +
      view.getUint32(offset + HEADER_SIZE + FOURCC_LENGTH);
  } else if (declared === SIZE_TO_END) {
    size = limit - offset;
  }
  if (size < header || offset + size > limit) {
    return null;
  }
  return {
    end: offset + size,
    start: offset + header,
    type: fourcc(bytes, offset + FOURCC_LENGTH),
  };
};

/** The sample-entry formats of one `stsd` box. */
const sampleEntries = (view: DataView, stsd: Box): string[] => {
  const formats: string[] = [];
  let offset = stsd.start + STSD_PREAMBLE;
  let entry = readBox(view, offset, stsd.end);
  while (entry) {
    formats.push(entry.type);
    offset = entry.end;
    entry = readBox(view, offset, stsd.end);
  }
  return formats;
};

const collectFormats = (
  view: DataView,
  start: number,
  end: number,
  depth: number,
  formats: string[]
): void => {
  let box = depth < MAX_DEPTH ? readBox(view, start, end) : null;
  while (box) {
    if (box.type === "stsd") {
      formats.push(...sampleEntries(view, box));
    } else if (CONTAINERS.has(box.type)) {
      collectFormats(view, box.start, box.end, depth + 1, formats);
    }
    box = readBox(view, box.end, end);
  }
};

/** Codec of the first video track, or `null` if none is recognised. */
export const detectVideoCodec = (bytes: Uint8Array): VideoCodec | null => {
  const view = new DataView(bytes.buffer, bytes.byteOffset, bytes.byteLength);
  const formats: string[] = [];
  collectFormats(view, 0, bytes.byteLength, 0, formats);
  for (const format of formats) {
    const codec = CODEC_BY_SAMPLE_ENTRY[format];
    if (codec) {
      return codec;
    }
  }
  return null;
};
