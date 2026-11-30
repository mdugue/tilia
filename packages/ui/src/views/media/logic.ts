import { normalizeName } from "@tilia/core";
import type { CropRect, MediaItem, TreeSnapshot } from "@tilia/core";

export type LinkFilter = "all" | "linked" | "unlinked";
export type KindFilter = "all" | "images" | "documents";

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

/** What the import dialog offers; any other dropped file is stored as is. */
export const MEDIA_EXTENSIONS = [
  "jpg",
  "jpeg",
  "png",
  "webp",
  "gif",
  "avif",
  "bmp",
  "tif",
  "tiff",
  "heic",
  "svg",
  "pdf",
  "txt",
  "mp3",
  "wav",
  "mp4",
] as const;

export const isImage = (mimeType: string): boolean =>
  mimeType.startsWith("image/");

export type MediaKind = "image" | "audio" | "video" | "text" | "file";

const KIND_BY_PREFIX: readonly (readonly [string, MediaKind])[] = [
  ["image/", "image"],
  ["audio/", "audio"],
  ["video/", "video"],
  ["text/", "text"],
  ["application/pdf", "text"],
];

/** Coarse file kind, used to pick an icon. */
export const mediaKindOf = (mimeType: string): MediaKind =>
  KIND_BY_PREFIX.find(([prefix]) => mimeType.startsWith(prefix))?.[1] ?? "file";

const searchTextOf = (item: MediaItem): string =>
  normalizeName(
    [item.title, item.description, item.originalName, item.transcription]
      .filter(Boolean)
      .join(" ")
  );

const matchesKind = (item: MediaItem, kind: KindFilter): boolean =>
  kind === "all" || isImage(item.mimeType) === (kind === "images");

/** Media matching all filters, newest import first. */
export const filterMedia = (
  snapshot: TreeSnapshot,
  filter: MediaFilter
): MediaItem[] => {
  const tokens = normalizeName(filter.query).split(" ").filter(Boolean);
  const result: MediaItem[] = [];
  for (const item of snapshot.media.values()) {
    const linked = (snapshot.mediaLinksByMedia.get(item.id)?.length ?? 0) > 0;
    const linkOk =
      filter.link === "all" || linked === (filter.link === "linked");
    if (linkOk && matchesKind(item, filter.kind)) {
      const text = tokens.length > 0 ? searchTextOf(item) : "";
      if (tokens.every((token) => text.includes(token))) {
        result.push(item);
      }
    }
  }
  return result.toSorted(
    (a, b) => b.createdAt - a.createdAt || a.id.localeCompare(b.id)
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

const BYTE_STEP = 1024;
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
  duplicates: number;
  failed: number;
  /** The newest item created by this import, if any. */
  lastId: string | null;
}

export const EMPTY_IMPORT: ImportSummary = {
  duplicates: 0,
  failed: 0,
  imported: 0,
  lastId: null,
};
