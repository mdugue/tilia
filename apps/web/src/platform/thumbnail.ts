import type {
  CropRect,
  MediaDerivativeAdapter,
  ThumbnailResult,
} from "@tilia/core";

import { toArrayBuffer } from "./media-store";

export const THUMBNAIL_MAX_EDGE = 256;
const WEBP = "image/webp";
const JPEG = "image/jpeg";
const QUALITY = 0.8;
const BASE64_CHUNK = 0x80_00;

export interface PixelRect {
  x: number;
  y: number;
  width: number;
  height: number;
}

const clamp = (value: number, min: number, max: number): number =>
  Math.min(Math.max(value, min), max);

/** Converts a fractional crop into whole source pixels inside the image. */
export const cropToPixels = (
  width: number,
  height: number,
  crop?: CropRect
): PixelRect => {
  if (!crop) {
    return { height, width, x: 0, y: 0 };
  }
  const x = clamp(Math.round(crop.x * width), 0, width - 1);
  const y = clamp(Math.round(crop.y * height), 0, height - 1);
  return {
    height: clamp(Math.round(crop.height * height), 1, height - y),
    width: clamp(Math.round(crop.width * width), 1, width - x),
    x,
    y,
  };
};

/** Scales down (never up) so the longer edge is at most `maxEdge`. */
export const fitWithin = (
  width: number,
  height: number,
  maxEdge: number = THUMBNAIL_MAX_EDGE
): { width: number; height: number } => {
  const scale = Math.min(1, maxEdge / Math.max(width, height));
  return {
    height: Math.max(1, Math.round(height * scale)),
    width: Math.max(1, Math.round(width * scale)),
  };
};

interface Surface {
  draw: (bitmap: ImageBitmap, source: PixelRect, opaque: boolean) => boolean;
  encode: (type: string) => Promise<Blob | null>;
}

const paint = (
  context: OffscreenCanvasRenderingContext2D | CanvasRenderingContext2D,
  size: { width: number; height: number },
  bitmap: ImageBitmap,
  source: PixelRect,
  opaque: boolean
): void => {
  context.clearRect(0, 0, size.width, size.height);
  if (opaque) {
    // JPEG has no alpha channel: flatten onto white instead of black.
    context.fillStyle = "#ffffff";
    context.fillRect(0, 0, size.width, size.height);
  }
  context.imageSmoothingQuality = "high";
  context.drawImage(
    bitmap,
    source.x,
    source.y,
    source.width,
    source.height,
    0,
    0,
    size.width,
    size.height
  );
};

const createOffscreenSurface = (size: {
  width: number;
  height: number;
}): Surface => {
  const canvas = new OffscreenCanvas(size.width, size.height);
  const context = canvas.getContext("2d");
  return {
    draw: (bitmap, source, opaque) => {
      if (!context) {
        return false;
      }
      paint(context, size, bitmap, source, opaque);
      return true;
    },
    encode: async (type) =>
      await canvas.convertToBlob({ quality: QUALITY, type }),
  };
};

const createElementSurface = (size: {
  width: number;
  height: number;
}): Surface => {
  const canvas = document.createElement("canvas");
  canvas.width = size.width;
  canvas.height = size.height;
  const context = canvas.getContext("2d");
  return {
    draw: (bitmap, source, opaque) => {
      if (!context) {
        return false;
      }
      paint(context, size, bitmap, source, opaque);
      return true;
    },
    encode: async (type) => {
      const { promise, resolve } = Promise.withResolvers<Blob | null>();
      canvas.toBlob(resolve, type, QUALITY);
      return await promise;
    },
  };
};

const toDataUrl = async (blob: Blob): Promise<string> => {
  const bytes = new Uint8Array(await blob.arrayBuffer());
  let binary = "";
  for (let offset = 0; offset < bytes.length; offset += BASE64_CHUNK) {
    binary += String.fromCodePoint(
      ...bytes.subarray(offset, offset + BASE64_CHUNK)
    );
  }
  return `data:${blob.type};base64,${btoa(binary)}`;
};

/** WebP where the browser can encode it (not Safari), else JPEG. */
const encode = async (
  surface: Surface,
  bitmap: ImageBitmap,
  source: PixelRect
): Promise<Blob | null> => {
  if (!surface.draw(bitmap, source, false)) {
    return null;
  }
  const webp = await surface.encode(WEBP);
  if (webp?.type === WEBP) {
    return webp;
  }
  surface.draw(bitmap, source, true);
  const jpeg = await surface.encode(JPEG);
  return jpeg?.type === JPEG ? jpeg : null;
};

const decode = async (
  bytes: Uint8Array,
  mimeType: string
): Promise<ImageBitmap | null> => {
  try {
    return await createImageBitmap(
      new Blob([toArrayBuffer(bytes)], { type: mimeType })
    );
  } catch {
    return null;
  }
};

const thumbnail: MediaDerivativeAdapter["thumbnail"] = async (
  bytes,
  mimeType,
  crop
): Promise<ThumbnailResult | null> => {
  if (!mimeType.toLowerCase().startsWith("image/")) {
    return null;
  }
  const bitmap = await decode(bytes, mimeType);
  if (!bitmap) {
    return null;
  }
  try {
    const { width, height } = bitmap;
    if (width === 0 || height === 0) {
      return null;
    }
    const source = cropToPixels(width, height, crop);
    const size = fitWithin(source.width, source.height);
    const surface =
      typeof OffscreenCanvas === "undefined"
        ? createElementSurface(size)
        : createOffscreenSurface(size);
    const blob = await encode(surface, bitmap, source);
    if (!blob) {
      return null;
    }
    return { dataUrl: await toDataUrl(blob), height, width };
  } catch {
    return null;
  } finally {
    bitmap.close();
  }
};

export const createDerivativeAdapter = (): MediaDerivativeAdapter => ({
  thumbnail,
});
