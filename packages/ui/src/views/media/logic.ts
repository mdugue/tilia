import {
  hasMediaFile,
  isSupportedMediaFile,
  originalMedia,
  mediaKindOf,
  resolveMimeType,
} from "@urahn/core";
import type { CropRect, MediaItem, MediaKind, TreeSnapshot } from "@urahn/core";

import { byRank } from "../../lib/search";
import type { SearchResult } from "../../lib/search";

/** `missing`: items whose file is not in the project. */
export type LinkFilter = "all" | "linked" | "unlinked" | "missing";
export type KindFilter = "all" | "images" | "videos" | "audio" | "documents";

export const KIND_FILTERS: readonly KindFilter[] = [
  "all",
  "images",
  "videos",
  "audio",
  "documents",
];

export interface MediaFilter {
  query: string;
  link: LinkFilter;
  kind: KindFilter;
}

export const EMPTY_MEDIA_FILTER: MediaFilter = {
  kind: "all",
  link: "all",
  query: "",
};

export const isImage = (mimeType: string): boolean =>
  mimeType.startsWith("image/");

type TypedItem = Pick<MediaItem, "mimeType" | "fileExtension">;

/**
 * MIME type to act on. Items imported before a format was known carry
 * `application/octet-stream`; their extension still tells what they are.
 */
export const effectiveMimeType = (item: TypedItem): string =>
  resolveMimeType(`file.${item.fileExtension}`, item.mimeType);

export const kindOfItem = (item: TypedItem): MediaKind =>
  mediaKindOf(effectiveMimeType(item));

const FILTER_OF_KIND: Record<MediaKind, KindFilter> = {
  audio: "audio",
  file: "documents",
  image: "images",
  pdf: "documents",
  text: "documents",
  video: "videos",
};

const BYTES_PER_KILOBYTE = 1024;
const AUTO_LOAD_LIMIT_MEGABYTES = 150;
const TEXT_PREVIEW_KILOBYTES = 200;

/** Larger originals are only read into memory when the user asks for it. */
export const AUTO_LOAD_LIMIT_BYTES =
  AUTO_LOAD_LIMIT_MEGABYTES * BYTES_PER_KILOBYTE * BYTES_PER_KILOBYTE;

export const shouldAutoLoad = (item: Pick<MediaItem, "byteSize">): boolean =>
  item.byteSize <= AUTO_LOAD_LIMIT_BYTES;

export const TEXT_PREVIEW_LIMIT_BYTES =
  TEXT_PREVIEW_KILOBYTES * BYTES_PER_KILOBYTE;

export interface TextPreview {
  text: string;
  truncated: boolean;
}

/** The beginning of a text file, decoded as UTF-8. */
export const decodeTextPreview = (
  bytes: Uint8Array,
  limit: number = TEXT_PREVIEW_LIMIT_BYTES
): TextPreview => ({
  text: new TextDecoder().decode(bytes.subarray(0, limit)),
  truncated: bytes.byteLength > limit,
});

export type PlaybackHint = "apple" | "generic";

const APPLE_PLAYABLE = new Set(["video/mp4", "video/quicktime", "video/x-m4v"]);

/** Which advice fits a video this engine could not play. */
export const playbackHintOf = (
  mimeType: string,
  platformKind: "web" | "desktop"
): PlaybackHint =>
  platformKind === "web" && APPLE_PLAYABLE.has(mimeType.toLowerCase())
    ? "apple"
    : "generic";

/** Splits files into those the import accepts and the names of the rest. */
export const splitSupported = <File extends { name: string }>(
  files: readonly File[]
): { supported: File[]; unsupported: string[] } => {
  const supported: File[] = [];
  const unsupported: string[] = [];
  for (const file of files) {
    if (isSupportedMediaFile(file.name)) {
      supported.push(file);
    } else {
      unsupported.push(file.name);
    }
  }
  return { supported, unsupported };
};

const MAX_LISTED_NAMES = 5;
const DOT_EXTENSION = /\.(?<extension>[A-Za-z0-9]{1,8})$/u;

/** Wording parts for the "not imported" message: names and their types. */
export const describeUnsupported = (
  names: readonly string[]
): { names: string; types: string } => {
  const types = new Set<string>();
  for (const name of names) {
    const extension = DOT_EXTENSION.exec(name)?.groups?.extension;
    types.add(extension ? `.${extension.toLowerCase()}` : "?");
  }
  const listed = names.slice(0, MAX_LISTED_NAMES).join(", ");
  return {
    names: names.length > MAX_LISTED_NAMES ? `${listed}, …` : listed,
    types: [...types].join(", "),
  };
};

/** The kind an item is filtered by ("documents" for PDFs and texts). */
export const kindFilterOf = (item: MediaItem): KindFilter =>
  FILTER_OF_KIND[kindOfItem(item)];

const matchesKind = (item: MediaItem, kind: KindFilter): boolean =>
  kind === "all" || kindFilterOf(item) === kind;

/**
 * Media matching the filters and, where something is searched, found by
 * `search`. Better hits first, then the newest import.
 */
export const filterMedia = (
  snapshot: TreeSnapshot,
  filter: Pick<MediaFilter, "kind" | "link">,
  search: SearchResult | null = null
): MediaItem[] => {
  const result: MediaItem[] = [];
  // Derivatives (playback copies) belong to their original, not the list.
  for (const item of originalMedia(snapshot.media.values())) {
    const linked = (snapshot.mediaLinksByMedia.get(item.id)?.length ?? 0) > 0;
    const linkOk =
      filter.link === "all" ||
      (filter.link === "missing"
        ? !hasMediaFile(item)
        : linked === (filter.link === "linked"));
    const found = !search || search.finds.has(item.id);
    if (found && linkOk && matchesKind(item, filter.kind)) {
      result.push(item);
    }
  }
  const byHit = byRank(search);
  return result.toSorted(
    (a, b) =>
      byHit(a, b) || b.createdAt - a.createdAt || a.id.localeCompare(b.id)
  );
};

/** Splits a list into gallery rows of `size` tiles. */
export const chunk = <Item>(items: readonly Item[], size: number): Item[][] => {
  const width = Math.max(1, Math.floor(size));
  const rows: Item[][] = [];
  for (let start = 0; start < items.length; start += width) {
    rows.push(items.slice(start, start + width));
  }
  return rows;
};

const MIN_COLUMNS = 2;

/** Tiles per row for a gallery of the given pixel width. */
export const columnsFor = (width: number, minTileWidth: number): number =>
  Math.max(MIN_COLUMNS, Math.floor(width / minTileWidth));

const BYTE_STEP = BYTES_PER_KILOBYTE;
const BYTE_UNITS = ["B", "KB", "MB", "GB"] as const;

export const formatBytes = (bytes: number, locale = "de"): string => {
  let value = bytes;
  let unit = 0;
  while (value >= BYTE_STEP && unit < BYTE_UNITS.length - 1) {
    value /= BYTE_STEP;
    unit += 1;
  }
  const formatted = new Intl.NumberFormat(locale, {
    maximumFractionDigits: unit === 0 ? 0 : 1,
  }).format(value);
  return `${formatted} ${BYTE_UNITS[unit] ?? "B"}`;
};

const SHORT_HASH_LENGTH = 12;

export const shortHash = (sha256: string): string =>
  sha256.slice(0, SHORT_HASH_LENGTH);

export const REGION_FIELDS = ["x", "y", "width", "height"] as const;
export type RegionField = (typeof REGION_FIELDS)[number];
export type RegionDraft = Record<RegionField, string>;

const PERCENT = 100;
const PERCENT_PRECISION = 10;
const DECIMAL = /^\d+(?:[.,]\d+)?$/u;

const toPercent = (fraction: number): number =>
  Math.round(fraction * PERCENT * PERCENT_PRECISION) / PERCENT_PRECISION;

const clampFraction = (value: number): number =>
  Math.min(Math.max(value, 0), 1);

/** Stored fractions (0..1) as percentages with one decimal, clamped. */
export const cropToPercent = (rect: CropRect): Record<RegionField, number> => {
  const x = clampFraction(rect.x);
  const y = clampFraction(rect.y);
  return {
    height: toPercent(Math.min(clampFraction(rect.height), 1 - y)),
    width: toPercent(Math.min(clampFraction(rect.width), 1 - x)),
    x: toPercent(x),
    y: toPercent(y),
  };
};

export const regionDraftOf = (rect: CropRect): RegionDraft => {
  const percent = cropToPercent(rect);
  return {
    height: String(percent.height),
    width: String(percent.width),
    x: String(percent.x),
    y: String(percent.y),
  };
};

export interface PixelSize {
  width: number;
  height: number;
}

const FRACTION_PRECISION = 10_000;

const roundFraction = (value: number): number =>
  Math.round(clampFraction(value) * FRACTION_PRECISION) / FRACTION_PRECISION;

/** A stored region (fractions) in the pixels of an image of `size`. */
export const regionToPixels = (rect: CropRect, size: PixelSize): CropRect => ({
  height: rect.height * size.height,
  width: rect.width * size.width,
  x: rect.x * size.width,
  y: rect.y * size.height,
});

/** A selection in image pixels as the fractions that are stored. */
export const regionFromPixels = (crop: CropRect, size: PixelSize): CropRect => {
  const x = roundFraction(crop.x / size.width);
  const y = roundFraction(crop.y / size.height);
  // Rounded on their own, origin and extent could add up to more than 1.
  return {
    height: Math.min(roundFraction(crop.height / size.height), 1 - y),
    width: Math.min(roundFraction(crop.width / size.width), 1 - x),
    x,
    y,
  };
};

export const DEFAULT_REGION: CropRect = {
  height: 0.5,
  width: 0.5,
  x: 0.25,
  y: 0.25,
};

export type RegionResult =
  | { ok: true; rect: CropRect }
  | { ok: false; invalid: RegionField[] };

const parsePercent = (text: string): number | null => {
  const trimmed = text.trim();
  if (!DECIMAL.test(trimmed)) {
    return null;
  }
  const value = Number(trimmed.replace(",", "."));
  return value <= PERCENT ? value : null;
};

/**
 * Validates a region typed in percent: every value within 0–100, a positive
 * size, and the rectangle inside the image. Returns fractions on success.
 */
export const parseRegion = (draft: RegionDraft): RegionResult => {
  const values = {
    height: parsePercent(draft.height),
    width: parsePercent(draft.width),
    x: parsePercent(draft.x),
    y: parsePercent(draft.y),
  };
  const invalid = new Set<RegionField>();
  for (const field of REGION_FIELDS) {
    if (values[field] === null) {
      invalid.add(field);
    }
  }
  const { x, y, width, height } = values;
  if (width !== null && (width === 0 || (x ?? 0) + width > PERCENT)) {
    invalid.add("width");
  }
  if (height !== null && (height === 0 || (y ?? 0) + height > PERCENT)) {
    invalid.add("height");
  }
  if (
    invalid.size > 0 ||
    x === null ||
    y === null ||
    width === null ||
    height === null
  ) {
    return {
      invalid: REGION_FIELDS.filter((field) => invalid.has(field)),
      ok: false,
    };
  }
  return {
    ok: true,
    rect: {
      height: height / PERCENT,
      width: width / PERCENT,
      x: x / PERCENT,
      y: y / PERCENT,
    },
  };
};

export interface ImportSummary {
  imported: number;
  /** Files that an item without a file was waiting for. */
  supplied: number;
  duplicates: number;
  /** Files that could not be read or stored. */
  failed: number;
  /** The newest item created by this import, if any. */
  lastId: string | null;
  /** New HEVC videos: candidates for a playback copy. */
  hevcIds: readonly string[];
}

export const EMPTY_IMPORT: ImportSummary = {
  duplicates: 0,
  failed: 0,
  hevcIds: [],
  imported: 0,
  lastId: null,
  supplied: 0,
};

/**
 * What lets a picture be dragged out of the page as a file under its own
 * name: the `DownloadURL` entry of a drag (Chromium engines only; others
 * ignore it and drag the picture as before). The name must not contain a
 * colon, which separates the three parts.
 */
export const dragOutEntry = (
  item: Pick<
    MediaItem,
    "originalName" | "sha256" | "fileExtension" | "mimeType"
  >,
  url: string
): string => {
  const name = (
    item.originalName ?? `${item.sha256}.${item.fileExtension}`
  ).replaceAll(":", "-");
  return `${item.mimeType || "application/octet-stream"}:${name}:${url}`;
};
