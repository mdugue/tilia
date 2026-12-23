/**
 * Thumbnails made with plain browser APIs, the same in the browser and in
 * the desktop app: both pass `createThumbnail` on as their derivative
 * adapter (`@urahn/ui/thumbnail`).
 */
import type { CropRect, MediaDerivativeAdapter } from "@urahn/core";

export const THUMBNAIL_MAX_EDGE = 256;

const QUALITY = 0.8;
const BASE64_CHUNK_SIZE = 0x80_00;
const OPAQUE = 255;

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

interface Encoding {
  type: string;
  quality?: number;
}

const WEBP: Encoding = { quality: QUALITY, type: "image/webp" };

/**
 * What to write where the browser cannot write WebP (Safari and WKWebView on
 * macOS give PNG instead): JPEG, which is far smaller for a photo, unless
 * the picture lets something shine through. Goes by the pixels (RGBA), since
 * the file's type does not tell.
 */
export const encodingWithoutWebp = (pixels: Uint8ClampedArray): Encoding => {
  for (let alpha = 3; alpha < pixels.length; alpha += 4) {
    if (pixels[alpha] !== OPAQUE) {
      return { type: "image/png" };
    }
  }
  return { quality: QUALITY, type: "image/jpeg" };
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
  image: CanvasImageSource,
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
    image,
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

/** The canvas in this encoding; `null` where the browser cannot write it. */
const encodeAs = async (
  canvas: OffscreenCanvas | HTMLCanvasElement,
  { quality, type }: Encoding
): Promise<Blob | null> => {
  const blob =
    canvas instanceof HTMLCanvasElement
      ? await canvasToBlob(canvas, type, quality)
      : await canvas.convertToBlob({ quality, type });
  // An unsupported type silently yields PNG; accept only what was asked for.
  return blob?.type === type ? blob : null;
};

const encode = async (
  canvas: OffscreenCanvas | HTMLCanvasElement
): Promise<Blob | null> => {
  const webp = await encodeAs(canvas, WEBP);
  if (webp) {
    return webp;
  }
  const context = canvas.getContext("2d");
  if (context === null) {
    return null;
  }
  const { data } = context.getImageData(0, 0, canvas.width, canvas.height);
  return await encodeAs(canvas, encodingWithoutWebp(data));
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

// --- Sources: still images, SVG and video poster frames -------------------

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

/**
 * `MediaDerivativeAdapter.thumbnail`: images (including SVG) are scaled
 * down, videos contribute a poster frame; `null` for everything else and
 * for anything this engine cannot decode.
 */
export const createThumbnail: MediaDerivativeAdapter["thumbnail"] = async (
  bytes,
  mimeType,
  crop
) => {
  const kind = thumbnailSourceOf(mimeType);
  if (kind === "none") {
    return null;
  }
  // The copy is backed by a plain ArrayBuffer, which is what Blob accepts.
  const blob = new Blob([new Uint8Array(bytes)], { type: mimeType });
  const drawable = await loadDrawable(kind, blob);
  if (!drawable) {
    return null;
  }
  try {
    // The size describes the ORIGINAL (for videos the intrinsic frame size);
    // it ends up in `media_items.width/height` and converts crop regions.
    const { width, height } = drawable;
    const geometry = computeThumbnailGeometry(width, height, crop);
    const canvas = draw(drawable.source, geometry);
    const encoded = canvas === null ? null : await encode(canvas);
    if (encoded === null) {
      return null;
    }
    return { dataUrl: await toDataUrl(encoded), height, width };
  } catch {
    return null;
  } finally {
    drawable.release();
  }
};
