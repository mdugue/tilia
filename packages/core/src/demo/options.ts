import type { MediaDerivativeAdapter, MediaStoreAdapter } from "../ports";

export interface DemoOptions {
  /** Where generated media files are stored. Without it no media is created. */
  files?: MediaStoreAdapter;
  /** Optional real thumbnails for raster images; SVGs embed themselves. */
  derivatives?: MediaDerivativeAdapter;
  /** Called with 0..1 while generating/writing, for a progress bar. */
  onProgress?: (fraction: number, phase: string) => void;
}

export interface DemoResult {
  homePersonId: string;
  personCount: number;
  mediaCount: number;
}
