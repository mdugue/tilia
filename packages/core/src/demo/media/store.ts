import { dateToColumns } from "../../dates";
import { sha256Hex } from "../../media/service";
import type { MediaFileRef } from "../../ports";
import { dataUrlOf } from "../kit/base64";
import type { DemoBuilder } from "../kit/builder";
import type { DemoOptions, PortraitAsset } from "../options";
import type { MediaContent, MediaDraft } from "./types";

/*
 * Stores generated media exactly like imported files: content-addressed by
 * SHA-256 in the media store, one `media_items` row per distinct file and
 * `media_links` to the records it shows. Files are written in bounded
 * parallel batches; the rows go into the builder and thus into the single
 * atomic write of the tree.
 */

const BATCH_SIZE = 32;
const MIME_TYPES = {
  pdf: "application/pdf",
  png: "image/png",
  svg: "image/svg+xml",
} as const;

const encoder = new TextEncoder();

const bytesOf = (content: MediaContent): Uint8Array =>
  content.format === "svg" ? encoder.encode(content.svg) : content.bytes;

const PHOTO_EXTENSIONS = {
  "image/jpeg": "jpg",
  "image/png": "png",
  "image/webp": "webp",
} as const;

interface Prepared {
  draft: MediaDraft;
  bytes: Uint8Array;
  ref: MediaFileRef;
  mimeType: string;
  thumbnail: string;
  width: number;
  height: number;
  /** Set when the real picture replaced the generated one. */
  photo?: PortraitAsset;
}

interface LoadedPhoto {
  bytes: Uint8Array;
  sha256: string;
}

type PhotoLoader = (asset: PortraitAsset) => Promise<LoadedPhoto | null>;

/**
 * Loads every picture of the provider at most once. A picture that cannot
 * be loaded (offline, missing file) gives `null`, and the portraits that
 * wanted it keep their generated drawing.
 */
const createPhotoLoader = (options: DemoOptions): PhotoLoader => {
  const { portraits } = options;
  const loaded = new Map<string, Promise<LoadedPhoto | null>>();
  const load = async (asset: PortraitAsset): Promise<LoadedPhoto | null> => {
    try {
      const bytes = await portraits?.load(asset);
      return bytes && bytes.byteLength > 0
        ? { bytes, sha256: await sha256Hex(bytes) }
        : null;
    } catch {
      return null;
    }
  };
  return async (asset) => {
    const pending = loaded.get(asset.id) ?? load(asset);
    loaded.set(asset.id, pending);
    return await pending;
  };
};

const photoDescription = (asset: PortraitAsset): string =>
  asset.credit === undefined
    ? "Porträt, Beispielbild"
    : `Porträt, Beispielbild. ${asset.credit}`;

const preparePhoto = async (
  draft: MediaDraft,
  photo: PortraitAsset,
  file: LoadedPhoto,
  options: DemoOptions
): Promise<Prepared> => {
  const derived = await options.derivatives?.thumbnail(
    file.bytes,
    photo.mimeType
  );
  return {
    bytes: file.bytes,
    draft,
    height: derived?.height ?? photo.height,
    mimeType: photo.mimeType,
    photo,
    ref: { extension: PHOTO_EXTENSIONS[photo.mimeType], sha256: file.sha256 },
    thumbnail: derived?.dataUrl ?? dataUrlOf(file.bytes, photo.mimeType),
    width: derived?.width ?? photo.width,
  };
};

/** Hashes one draft and builds its embedded preview. */
const prepareGenerated = async (
  draft: MediaDraft,
  options: DemoOptions
): Promise<Prepared> => {
  const { content } = draft;
  const mimeType = MIME_TYPES[content.format];
  const bytes = bytesOf(content);
  const ref = { extension: content.format, sha256: await sha256Hex(bytes) };
  const size = { height: draft.height, width: draft.width };
  if (content.format === "svg") {
    return {
      ...size,
      bytes,
      draft,
      mimeType,
      ref,
      thumbnail: dataUrlOf(bytes, mimeType),
    };
  }
  const derived = await options.derivatives?.thumbnail(bytes, mimeType);
  if (derived) {
    return {
      bytes,
      draft,
      height: derived.height,
      mimeType,
      ref,
      thumbnail: derived.dataUrl,
      width: derived.width,
    };
  }
  const thumbnail =
    content.format === "png"
      ? dataUrlOf(content.preview, MIME_TYPES.png)
      : dataUrlOf(encoder.encode(content.preview), MIME_TYPES.svg);
  return { ...size, bytes, draft, mimeType, ref, thumbnail };
};

const prepare = async (
  draft: MediaDraft,
  options: DemoOptions,
  loadPhoto: PhotoLoader
): Promise<Prepared> => {
  const file = draft.photo ? await loadPhoto(draft.photo) : null;
  return draft.photo && file
    ? await preparePhoto(draft, draft.photo, file, options)
    : await prepareGenerated(draft, options);
};

/**
 * Generated files are shared by content. A real portrait is one file in the
 * store, but every person gets a media item of their own for it: the item
 * carries that person's name and year.
 */
const itemKeyOf = (prepared: Prepared): string =>
  prepared.photo && prepared.draft.primaryFor !== undefined
    ? `${prepared.ref.sha256}:${prepared.draft.primaryFor}`
    : prepared.ref.sha256;

const addRows = (
  builder: DemoBuilder,
  prepared: Prepared,
  known: Map<string, string>
): void => {
  const { draft, ref } = prepared;
  const key = itemKeyOf(prepared);
  let mediaId = known.get(key);
  if (mediaId === undefined) {
    mediaId = builder.addMedia({
      byteSize: prepared.bytes.byteLength,
      description: prepared.photo
        ? photoDescription(prepared.photo)
        : draft.description,
      fileExtension: ref.extension,
      height: prepared.height,
      mimeType: prepared.mimeType,
      originalName: `${draft.name}.${ref.extension}`,
      sha256: ref.sha256,
      thumbnailDataUrl: prepared.thumbnail,
      title: draft.title,
      transcription: draft.transcription,
      transcriptionStatus: draft.transcriptionStatus ?? "manual",
      width: prepared.width,
      ...dateToColumns(draft.date ?? null),
    });
    known.set(key, mediaId);
  }
  for (const [index, link] of draft.links.entries()) {
    builder.linkMedia(mediaId, link.target, {
      caption: link.caption,
      cropRect: link.cropRect,
      sortOrder: index,
    });
  }
  if (draft.primaryFor !== undefined) {
    builder.setPrimaryMedia(draft.primaryFor, mediaId);
  }
};

export interface StoredMedia {
  /** `media_items` rows. */
  items: number;
  /** Size of the distinct files. */
  bytes: number;
}

/**
 * Writes the files of all drafts and queues their rows. `progress` is
 * called with 0..1 as the batches complete.
 */
export const storeMedia = async (
  builder: DemoBuilder,
  drafts: readonly MediaDraft[],
  options: DemoOptions,
  progress: (fraction: number) => void = () => {
    // No progress wanted.
  }
): Promise<StoredMedia> => {
  const { files } = options;
  const known = new Map<string, string>();
  const stored = new Set<string>();
  let bytes = 0;
  if (!files) {
    return { bytes, items: 0 };
  }
  const loadPhoto = createPhotoLoader(options);
  const put = async (prepared: Prepared): Promise<void> => {
    if (!(await files.has(prepared.ref))) {
      await files.put(prepared.ref, prepared.bytes);
    }
  };
  for (let start = 0; start < drafts.length; start += BATCH_SIZE) {
    const batch = await Promise.all(
      drafts
        .slice(start, start + BATCH_SIZE)
        .map(async (draft) => await prepare(draft, options, loadPhoto))
    );
    await Promise.all(batch.map(put));
    for (const prepared of batch) {
      if (!stored.has(prepared.ref.sha256)) {
        stored.add(prepared.ref.sha256);
        bytes += prepared.bytes.byteLength;
      }
      addRows(builder, prepared, known);
    }
    progress(Math.min(1, (start + BATCH_SIZE) / drafts.length));
  }
  return { bytes, items: known.size };
};
