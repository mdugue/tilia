import type { Locale } from "../locale";
import type { MediaDerivativeAdapter, MediaStoreAdapter } from "../ports";

export const PORTRAIT_AGE_GROUPS = ["child", "adult", "senior"] as const;

export type PortraitAgeGroup = (typeof PORTRAIT_AGE_GROUPS)[number];

/**
 * Describes one real portrait picture the application ships. The demo
 * generators only see this description; the bytes stay with the platform
 * and are fetched through `PortraitProvider.load` when a demo is created.
 */
export interface PortraitAsset {
  /** Stable key, e.g. the file name. The assignment is seeded with it. */
  id: string;
  sex: "F" | "M";
  ageGroup: PortraitAgeGroup;
  /** First and last year in which a picture like this could be made. */
  fromYear: number;
  toYear: number;
  mimeType: "image/jpeg" | "image/png" | "image/webp";
  /** Pixel size of the file. */
  width: number;
  height: number;
  /** Shown in the description of the media item, e.g. author and licence. */
  credit?: string;
}

export interface PortraitProvider {
  list: readonly PortraitAsset[];
  /** The file of one asset. A rejection falls back to a generated picture. */
  load: (asset: PortraitAsset) => Promise<Uint8Array>;
}

export interface DemoOptions {
  /** Where generated media files are stored. Without it no media is created. */
  files?: MediaStoreAdapter;
  /** Optional real thumbnails for raster images; SVGs embed themselves. */
  derivatives?: MediaDerivativeAdapter;
  /**
   * Real portrait pictures for the persons. Without it, and for everyone no
   * picture fits, the portraits are generated drawings.
   */
  portraits?: PortraitProvider;
  /**
   * Language of the free texts (occupations, roles, notes, picture titles).
   * German, the source language, when left out; see `texts.ts`.
   */
  locale?: Locale;
  /** Called with 0..1 while generating/writing, for a progress bar. */
  onProgress?: (fraction: number, phase: string) => void;
}

export interface DemoResult {
  homePersonId: string;
  personCount: number;
  mediaCount: number;
}
