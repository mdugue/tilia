import type { CropRect } from "../../ports";

const MEDIUM_BY_MIME_PREFIX: readonly (readonly [string, string])[] = [
  ["image/", "PHOTO"],
  ["audio/", "AUDIO"],
  ["video/", "VIDEO"],
];

/** GEDCOM 7 `MEDI` value implied by a media type, if any. */
export const mediumOfMimeType = (mimeType: string): string | undefined =>
  MEDIUM_BY_MIME_PREFIX.find(([prefix]) => mimeType.startsWith(prefix))?.[1];

export interface PixelCrop {
  top: number;
  left: number;
  height: number;
  width: number;
}

interface Size {
  width: number;
  height: number;
}

const isFraction = (value: number): boolean => value >= 0 && value <= 1;

/** GEDCOM 7 CROP pixels to Tilia's fractional rectangle. */
export const cropToFractions = (
  crop: PixelCrop,
  size: Size
): CropRect | null => {
  if (size.width <= 0 || size.height <= 0) {
    return null;
  }
  const rect: CropRect = {
    height: crop.height / size.height,
    width: crop.width / size.width,
    x: crop.left / size.width,
    y: crop.top / size.height,
  };
  const isValid =
    Object.values(rect).every(isFraction) && rect.width > 0 && rect.height > 0;
  return isValid ? rect : null;
};

export const cropToPixels = (rect: CropRect, size: Size): PixelCrop => ({
  height: Math.round(rect.height * size.height),
  left: Math.round(rect.x * size.width),
  top: Math.round(rect.y * size.height),
  width: Math.round(rect.width * size.width),
});
