import { and, eq, isNull } from "drizzle-orm";

import { mediaItems } from "../schema";
import type { MediaItem } from "../snapshot/types";
import { stripExtension } from "./formats";
import { hasMediaFile, sha256Hex } from "./service";
import type { MediaServices } from "./service";

/** `media_items.derivative_kind` of an H.264/AAC MP4 made for playback. */
export const PLAYBACK_DERIVATIVE = "playback";
const PLAYBACK_EXTENSION = "mp4";
const PLAYBACK_MIME = "video/mp4";

/**
 * What `createPlaybackCopy` hands to `MediaDerivativeAdapter.derive` as
 * `operation.options` (the port types them as `Record<string, unknown>`).
 */
export interface PlaybackDeriveOptions {
  /** Called with a fraction 0..1 while the conversion runs. */
  onProgress?: (fraction: number) => void;
  /** Aborting it stops the conversion. */
  signal?: AbortSignal;
}

const isProgressCallback = (
  value: unknown
): value is (fraction: number) => void => typeof value === "function";

/** Reads the playback options back out of the untyped port argument. */
export const readPlaybackOptions = (
  options: Record<string, unknown> | undefined
): PlaybackDeriveOptions => ({
  onProgress: isProgressCallback(options?.onProgress)
    ? options.onProgress
    : undefined,
  signal: options?.signal instanceof AbortSignal ? options.signal : undefined,
});

type DerivativeFields = Pick<MediaItem, "derivedFromId">;

/** Derivatives (e.g. playback copies) are not catalogue items of their own. */
export const isDerivative = (item: DerivativeFields): boolean =>
  item.derivedFromId !== null && item.derivedFromId !== undefined;

/** The media a user catalogued: everything except derivatives. */
export const originalMedia = <Item extends DerivativeFields>(
  items: Iterable<Item>
): Item[] => {
  const result: Item[] = [];
  for (const item of items) {
    if (!isDerivative(item)) {
      result.push(item);
    }
  }
  return result;
};

/** The playback copy of a media item, if one was created. */
export const playbackCopyOf = (
  snapshot: { media: ReadonlyMap<string, MediaItem> },
  mediaId: string
): MediaItem | null => {
  for (const item of snapshot.media.values()) {
    if (
      item.derivedFromId === mediaId &&
      item.derivativeKind === PLAYBACK_DERIVATIVE
    ) {
      return item;
    }
  }
  return null;
};

export type PlaybackCopyResult =
  | { status: "created" | "existing"; mediaId: string }
  /** The platform has no converter (or cannot convert this file). */
  | { status: "unavailable" }
  | { status: "cancelled" }
  | { status: "missing" };

const findCopy = async (
  services: MediaServices,
  mediaId: string
): Promise<string | null> => {
  const [existing] = await services.store.db
    .select({ id: mediaItems.id })
    .from(mediaItems)
    .where(
      and(
        eq(mediaItems.derivedFromId, mediaId),
        eq(mediaItems.derivativeKind, PLAYBACK_DERIVATIVE),
        isNull(mediaItems.deletedAt)
      )
    )
    .limit(1);
  return existing?.id ?? null;
};

const storeCopy = async (
  services: MediaServices,
  original: MediaItem,
  bytes: Uint8Array,
  mimeType: string
): Promise<string> => {
  const { store, files, derivatives } = services;
  const sha256 = await sha256Hex(bytes);
  const ref = { extension: PLAYBACK_EXTENSION, sha256 };
  if (!(await files.has(ref))) {
    await files.put(ref, bytes);
  }
  // The copy is decodable where the original may not be: use it to give the
  // original the poster frame and pixel size it could not get at import.
  const poster = original.thumbnailDataUrl
    ? null
    : await derivatives?.thumbnail(bytes, mimeType);
  const stem = stripExtension(original.originalName ?? original.sha256);
  return await store.write((tx) => {
    if (poster) {
      tx.update(mediaItems, original.id, {
        height: poster.height,
        thumbnailDataUrl: poster.dataUrl,
        width: poster.width,
      });
    }
    return tx.insert(mediaItems, {
      byteSize: bytes.byteLength,
      derivativeKind: PLAYBACK_DERIVATIVE,
      derivedFromId: original.id,
      fileExtension: PLAYBACK_EXTENSION,
      height: poster?.height ?? original.height,
      mimeType,
      originalName: `${stem}.playback.${PLAYBACK_EXTENSION}`,
      sha256,
      width: poster?.width ?? original.width,
    });
  });
};

/**
 * Creates an H.264/AAC MP4 that every engine plays, next to the untouched
 * original: the platform's `derive` converts, the result is stored
 * content-addressed as its own `media_items` row pointing at the original
 * (`derivedFromId`, `derivativeKind = "playback"`). An existing copy is
 * reused.
 */
export const createPlaybackCopy = async (
  services: MediaServices,
  mediaId: string,
  options: PlaybackDeriveOptions = {}
): Promise<PlaybackCopyResult> => {
  const { store, files, derivatives } = services;
  const existing = await findCopy(services, mediaId);
  if (existing) {
    return { mediaId: existing, status: "existing" };
  }
  const [original] = await store.db
    .select()
    .from(mediaItems)
    .where(and(eq(mediaItems.id, mediaId), isNull(mediaItems.deletedAt)))
    .limit(1);
  const bytes =
    original && hasMediaFile(original)
      ? await files.get({
          extension: original.fileExtension,
          sha256: original.sha256,
        })
      : null;
  if (!(original && bytes)) {
    return { status: "missing" };
  }
  if (!derivatives?.derive) {
    return { status: "unavailable" };
  }
  const derived = await derivatives.derive(bytes, original.mimeType, {
    kind: PLAYBACK_DERIVATIVE,
    options: { ...options },
  });
  if (options.signal?.aborted) {
    return { status: "cancelled" };
  }
  if (!derived) {
    return { status: "unavailable" };
  }
  return {
    mediaId: await storeCopy(
      services,
      original,
      derived.bytes,
      derived.mimeType || PLAYBACK_MIME
    ),
    status: "created",
  };
};
