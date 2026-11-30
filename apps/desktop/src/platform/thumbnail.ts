/**
 * Thumbnail generation with plain browser APIs (no Tauri imports), so the
 * same file works in the desktop webview and in the web app.
 */
import type { CropRect, MediaDerivativeAdapter } from "@tilia/core";

export const THUMBNAIL_MAX_EDGE = 256;

const JPEG_QUALITY = 0.82;
const WEBP_QUALITY = 0.8;
const BASE64_CHUNK_SIZE = 0x80_00;

export interface ThumbnailGeometry {
  /** Source rectangle in pixels of the original image. */
  sourceX: number;
  sourceY: number;
  sourceWidth: number;
  sourceHeight: number;
  /** Size of the thumbnail in pixels. */
  width: number;
  height: number;
}

const clamp = (value: number, min: number, max: number): number =>
  Math.min(Math.max(value, min), max);

/**
 * Resolves the optional crop (fractions 0..1) to source pixels and scales the
 * result so its longer edge is at most `maxEdge`. Never scales up.
 */
export const computeThumbnailGeometry = (
  imageWidth: number,
  imageHeight: number,
  crop?: CropRect,
  maxEdge: number = THUMBNAIL_MAX_EDGE
): ThumbnailGeometry => {
  const left = clamp(crop?.x ?? 0, 0, 1);
  const top = clamp(crop?.y ?? 0, 0, 1);
  const right = clamp(left + (crop?.width ?? 1), left, 1);
  const bottom = clamp(top + (crop?.height ?? 1), top, 1);

  const sourceX = Math.min(Math.round(left * imageWidth), imageWidth - 1);
  const sourceY = Math.min(Math.round(top * imageHeight), imageHeight - 1);
  const sourceWidth = clamp(
    Math.round((right - left) * imageWidth),
    1,
    imageWidth - sourceX
  );
  const sourceHeight = clamp(
    Math.round((bottom - top) * imageHeight),
    1,
    imageHeight - sourceY
  );

  const scale = Math.min(1, maxEdge / Math.max(sourceWidth, sourceHeight));
  return {
    height: Math.max(1, Math.round(sourceHeight * scale)),
    sourceHeight,
    sourceWidth,
    sourceX,
    sourceY,
    width: Math.max(1, Math.round(sourceWidth * scale)),
  };
};

/**
 * Encoders to try, best first. WebP is not encodable everywhere (WKWebView on
 * macOS falls back to PNG), so photos fall back to JPEG and everything else to
 * PNG, which keeps transparency.
 */
export const thumbnailEncodings = (
  sourceMimeType: string
): { type: string; quality?: number }[] => [
  { quality: WEBP_QUALITY, type: "image/webp" },
  sourceMimeType === "image/jpeg"
    ? { quality: JPEG_QUALITY, type: "image/jpeg" }
    : { type: "image/png" },
];

const decode = async (
  bytes: Uint8Array,
  mimeType: string
): Promise<ImageBitmap | null> => {
  try {
    // The copy is backed by a plain ArrayBuffer, which is what Blob accepts.
    const blob = new Blob([new Uint8Array(bytes)], { type: mimeType });
    return await createImageBitmap(blob);
  } catch {
    // The webview cannot decode this format (e.g. TIFF outside Safari).
    return null;
  }
};

const canvasToBlob = async (
  canvas: HTMLCanvasElement,
  type: string,
  quality?: number
): Promise<Blob | null> => {
  const { promise, resolve } = Promise.withResolvers<Blob | null>();
  canvas.toBlob(resolve, type, quality);
  return await promise;
};

const draw = (
  bitmap: ImageBitmap,
  geometry: ThumbnailGeometry
): OffscreenCanvas | HTMLCanvasElement | null => {
  const { width, height } = geometry;
  let canvas: OffscreenCanvas | HTMLCanvasElement | null = null;
  if (typeof OffscreenCanvas === "function") {
    canvas = new OffscreenCanvas(width, height);
  } else {
    canvas = document.createElement("canvas");
    canvas.width = width;
    canvas.height = height;
  }
  const context = canvas.getContext("2d");
  if (context === null) {
    return null;
  }
  context.imageSmoothingQuality = "high";
  context.drawImage(
    bitmap,
    geometry.sourceX,
    geometry.sourceY,
    geometry.sourceWidth,
    geometry.sourceHeight,
    0,
    0,
    width,
    height
  );
  return canvas;
};

const encode = async (
  canvas: OffscreenCanvas | HTMLCanvasElement,
  sourceMimeType: string
): Promise<Blob | null> => {
  for (const { quality, type } of thumbnailEncodings(sourceMimeType)) {
    const blob =
      canvas instanceof HTMLCanvasElement
        ? await canvasToBlob(canvas, type, quality)
        : await canvas.convertToBlob({ quality, type });
    // An unsupported type silently yields PNG; accept only what was asked for.
    if (blob?.type === type) {
      return blob;
    }
  }
  return null;
};

const toDataUrl = async (blob: Blob): Promise<string> => {
  const bytes = new Uint8Array(await blob.arrayBuffer());
  let binary = "";
  for (let start = 0; start < bytes.length; start += BASE64_CHUNK_SIZE) {
    binary += String.fromCodePoint(
      ...bytes.subarray(start, start + BASE64_CHUNK_SIZE)
    );
  }
  return `data:${blob.type};base64,${btoa(binary)}`;
};

/** `MediaDerivativeAdapter.thumbnail`; `null` for anything not decodable. */
export const createThumbnail: MediaDerivativeAdapter["thumbnail"] = async (
  bytes,
  mimeType,
  crop
) => {
  if (!mimeType.startsWith("image/")) {
    return null;
  }
  const bitmap = await decode(bytes, mimeType);
  if (bitmap === null) {
    return null;
  }
  try {
    const geometry = computeThumbnailGeometry(
      bitmap.width,
      bitmap.height,
      crop
    );
    const canvas = draw(bitmap, geometry);
    const blob = canvas === null ? null : await encode(canvas, mimeType);
    if (blob === null) {
      return null;
    }
    // The dimensions describe the ORIGINAL image; they end up in
    // `media_items.width/height` and are needed to convert crop regions.
    return {
      dataUrl: await toDataUrl(blob),
      height: bitmap.height,
      width: bitmap.width,
    };
  } finally {
    bitmap.close();
  }
};
