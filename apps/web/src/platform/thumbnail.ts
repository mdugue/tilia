import type {
  CropRect,
  MediaDerivativeAdapter,
  ThumbnailResult,
} from "@urahn/core";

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
  draw: (
    image: CanvasImageSource,
    source: PixelRect,
    opaque: boolean
  ) => boolean;
  encode: (type: string) => Promise<Blob | null>;
}

const paint = (
  context: OffscreenCanvasRenderingContext2D | CanvasRenderingContext2D,
  size: { width: number; height: number },
  image: CanvasImageSource,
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
    image,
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
    draw: (image, source, opaque) => {
      if (!context) {
        return false;
      }
      paint(context, size, image, source, opaque);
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
    draw: (image, source, opaque) => {
      if (!context) {
        return false;
      }
      paint(context, size, image, source, opaque);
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
  image: CanvasImageSource,
  source: PixelRect
): Promise<Blob | null> => {
  if (!surface.draw(image, source, false)) {
    return null;
  }
  const webp = await surface.encode(WEBP);
  if (webp?.type === WEBP) {
    return webp;
  }
  surface.draw(image, source, true);
  const jpeg = await surface.encode(JPEG);
  return jpeg?.type === JPEG ? jpeg : null;
};

// --- Sources: still images, SVG and video poster frames -------------------
// This block is the same in the web and the desktop adapter.

export const POSTER_TIMEOUT_MS = 5000;
const POSTER_FRACTION = 0.1;
const POSTER_MAX_SECONDS = 1;
const HAVE_METADATA = 1;
const HAVE_CURRENT_DATA = 2;
const PAINT_POLL_MS = 50;
const PAINT_ATTEMPTS = 60;

export type ThumbnailSourceKind = "image" | "video" | "none";

/** Which decoder a MIME type needs; audio, PDFs and the rest have none. */
export const thumbnailSourceOf = (mimeType: string): ThumbnailSourceKind => {
  const type = mimeType.toLowerCase();
  if (type.startsWith("image/")) {
    return "image";
  }
  return type.startsWith("video/") ? "video" : "none";
};

/** Poster position: 10 % into the video, but at most one second. */
export const posterTimeOf = (duration: number): number =>
  Number.isFinite(duration) && duration > 0
    ? Math.min(POSTER_MAX_SECONDS, duration * POSTER_FRACTION)
    : 0;

/** Starts a timer and returns the function that cancels it. */
export type StartTimer = (callback: () => void, ms: number) => () => void;

const startBrowserTimer: StartTimer = (callback, ms) => {
  const handle = setTimeout(callback, ms);
  return () => {
    clearTimeout(handle);
  };
};

/** Resolves to `null` when `work` takes longer than `ms`. */
export const withTimeout = async <Result>(
  work: Promise<Result>,
  ms: number,
  startTimer: StartTimer = startBrowserTimer
): Promise<Result | null> => {
  const { promise: expired, resolve } = Promise.withResolvers<null>();
  const cancel = startTimer(() => {
    resolve(null);
  }, ms);
  try {
    return await Promise.race([work, expired]);
  } finally {
    cancel();
  }
};

/** The part of `HTMLVideoElement` the poster logic needs (fakeable). */
export interface PosterVideo {
  readonly duration: number;
  readonly readyState: number;
  readonly videoWidth: number;
  readonly videoHeight: number;
  currentTime: number;
  addEventListener: (type: string, listener: () => void) => void;
  removeEventListener: (type: string, listener: () => void) => void;
}

/** `true` once `type` fires, `false` if the element reports an error first. */
const nextEvent = async (
  video: PosterVideo,
  type: string
): Promise<boolean> => {
  const { promise, resolve } = Promise.withResolvers<boolean>();
  const succeed = () => {
    resolve(true);
  };
  const fail = () => {
    resolve(false);
  };
  video.addEventListener(type, succeed);
  video.addEventListener("error", fail);
  try {
    return await promise;
  } finally {
    video.removeEventListener(type, succeed);
    video.removeEventListener("error", fail);
  }
};

/**
 * Moves a loading video to its poster frame and reports its intrinsic size.
 * `null` when the engine cannot decode it (e.g. HEVC in Chromium) or it has
 * no picture. It may never settle for a stalled file: wrap it in a timeout.
 */
export const seekToPosterFrame = async (
  video: PosterVideo
): Promise<{ width: number; height: number } | null> => {
  const hasMetadata =
    video.readyState >= HAVE_METADATA ||
    (await nextEvent(video, "loadedmetadata"));
  const { videoHeight: height, videoWidth: width } = video;
  if (!hasMetadata || width === 0 || height === 0) {
    return null;
  }
  const seeked = nextEvent(video, "seeked");
  video.currentTime = posterTimeOf(video.duration);
  if (!(await seeked)) {
    return null;
  }
  const hasFrame =
    video.readyState >= HAVE_CURRENT_DATA ||
    (await nextEvent(video, "loadeddata"));
  return hasFrame ? { height, width } : null;
};

/** Something a canvas can draw, with the pixel size of the original. */
interface Drawable {
  source: CanvasImageSource;
  width: number;
  height: number;
  release: () => void;
}

const loadBitmap = async (blob: Blob): Promise<Drawable | null> => {
  try {
    const bitmap = await createImageBitmap(blob);
    return {
      height: bitmap.height,
      release: () => {
        bitmap.close();
      },
      source: bitmap,
      width: bitmap.width,
    };
  } catch {
    // Not decodable this way: SVG everywhere, TIFF or HEIC outside WebKit.
    return null;
  }
};

/** `<img>` decodes what `createImageBitmap` rejects, above all SVG. */
const loadImageElement = async (blob: Blob): Promise<Drawable | null> => {
  if (typeof document === "undefined") {
    return null;
  }
  const url = URL.createObjectURL(blob);
  const image = document.createElement("img");
  image.src = url;
  try {
    await image.decode();
  } catch {
    URL.revokeObjectURL(url);
    return null;
  }
  return {
    height: image.naturalHeight,
    release: () => {
      URL.revokeObjectURL(url);
    },
    source: image,
    width: image.naturalWidth,
  };
};

/** Repeats `check` (pausing in between) until it holds or `attempts` end. */
export const pollUntil = async (
  check: () => boolean,
  attempts: number,
  pause: () => Promise<void>
): Promise<boolean> => {
  let remaining = attempts;
  while (remaining > 0) {
    if (check()) {
      return true;
    }
    remaining -= 1;
    await pause();
  }
  return false;
};

const sleep = async (ms: number): Promise<void> => {
  const { promise, resolve } = Promise.withResolvers<null>();
  startBrowserTimer(() => {
    resolve(null);
  }, ms);
  await promise;
};

/**
 * WebKit fires `seeked` before the frame can be drawn to a canvas; a video
 * that is not painted yet leaves the probe pixel fully transparent.
 */
const isPainted = (video: HTMLVideoElement): boolean => {
  const probe = document.createElement("canvas");
  probe.width = 1;
  probe.height = 1;
  const context = probe.getContext("2d", { willReadFrequently: true });
  if (!context) {
    return false;
  }
  context.drawImage(video, 0, 0, 1, 1);
  const ALPHA_CHANNEL = 3;
  const alpha = context.getImageData(0, 0, 1, 1).data[ALPHA_CHANNEL] ?? 0;
  return alpha > 0;
};

/** Playing the muted video makes the engine decode and present a frame. */
const nudge = async (video: HTMLVideoElement): Promise<void> => {
  try {
    await video.play();
  } catch {
    // Autoplay refused or the source went away: polling decides the rest.
  }
};

const loadVideoFrame = async (blob: Blob): Promise<Drawable | null> => {
  if (typeof document === "undefined") {
    return null;
  }
  const url = URL.createObjectURL(blob);
  const video = document.createElement("video");
  video.muted = true;
  video.playsInline = true;
  video.preload = "metadata";
  video.src = url;
  let released = false;
  const release = () => {
    released = true;
    video.pause();
    video.removeAttribute("src");
    video.load();
    URL.revokeObjectURL(url);
  };
  const prepare = async () => {
    const size = await seekToPosterFrame(video);
    if (!size) {
      return null;
    }
    const painted = await pollUntil(
      () => released || isPainted(video),
      PAINT_ATTEMPTS,
      async () => {
        void nudge(video);
        await sleep(PAINT_POLL_MS);
      }
    );
    return painted && !released ? size : null;
  };
  const size = await withTimeout(prepare(), POSTER_TIMEOUT_MS);
  if (!size) {
    release();
    return null;
  }
  video.pause();
  return { ...size, release, source: video };
};

const loadDrawable = async (
  kind: ThumbnailSourceKind,
  blob: Blob
): Promise<Drawable | null> => {
  if (kind === "none") {
    return null;
  }
  const drawable =
    kind === "video"
      ? await loadVideoFrame(blob)
      : ((await loadBitmap(blob)) ?? (await loadImageElement(blob)));
  if (drawable && (drawable.width === 0 || drawable.height === 0)) {
    // E.g. an SVG without intrinsic size: nothing meaningful to report.
    drawable.release();
    return null;
  }
  return drawable;
};

// --- End of the shared block ----------------------------------------------

/**
 * `MediaDerivativeAdapter.thumbnail`: images (including SVG) are scaled
 * down, videos contribute a poster frame; `null` for everything else and
 * for anything this engine cannot decode.
 */
const thumbnail: MediaDerivativeAdapter["thumbnail"] = async (
  bytes,
  mimeType,
  crop
): Promise<ThumbnailResult | null> => {
  const kind = thumbnailSourceOf(mimeType);
  if (kind === "none") {
    return null;
  }
  const blob = new Blob([toArrayBuffer(bytes)], { type: mimeType });
  const drawable = await loadDrawable(kind, blob);
  if (!drawable) {
    return null;
  }
  try {
    // The size describes the ORIGINAL (for videos the intrinsic frame size).
    const { width, height } = drawable;
    const source = cropToPixels(width, height, crop);
    const size = fitWithin(source.width, source.height);
    const surface =
      typeof OffscreenCanvas === "undefined"
        ? createElementSurface(size)
        : createOffscreenSurface(size);
    const encoded = await encode(surface, drawable.source, source);
    if (!encoded) {
      return null;
    }
    return { dataUrl: await toDataUrl(encoded), height, width };
  } catch {
    return null;
  } finally {
    drawable.release();
  }
};

export const createDerivativeAdapter = (): MediaDerivativeAdapter => ({
  thumbnail,
});
