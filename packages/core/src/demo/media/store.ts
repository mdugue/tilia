import { dateToColumns } from "../../dates";
import { sha256Hex } from "../../media/service";
import type { MediaFileRef } from "../../ports";
import { dataUrlOf } from "../kit/base64";
import type { DemoBuilder } from "../kit/builder";
import type { DemoOptions } from "../options";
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

interface Prepared {
  draft: MediaDraft;
  bytes: Uint8Array;
  ref: MediaFileRef;
  thumbnail: string;
  width: number;
  height: number;
}

/** Hashes one draft and builds its embedded preview. */
const prepare = async (
  draft: MediaDraft,
  options: DemoOptions
): Promise<Prepared> => {
  const { content } = draft;
  const bytes = bytesOf(content);
  const ref = { extension: content.format, sha256: await sha256Hex(bytes) };
  const size = { height: draft.height, width: draft.width };
  if (content.format === "svg") {
    return {
      ...size,
      bytes,
      draft,
      ref,
      thumbnail: dataUrlOf(bytes, MIME_TYPES.svg),
    };
  }
  const derived = await options.derivatives?.thumbnail(
    bytes,
    MIME_TYPES[content.format]
  );
  if (derived) {
    return {
      bytes,
      draft,
      height: derived.height,
      ref,
      thumbnail: derived.dataUrl,
      width: derived.width,
    };
  }
  const thumbnail =
    content.format === "png"
      ? dataUrlOf(content.preview, MIME_TYPES.png)
      : dataUrlOf(encoder.encode(content.preview), MIME_TYPES.svg);
  return { ...size, bytes, draft, ref, thumbnail };
};

const addRows = (
  builder: DemoBuilder,
  prepared: Prepared,
  known: Map<string, string>
): void => {
  const { draft, ref } = prepared;
  let mediaId = known.get(ref.sha256);
  if (mediaId === undefined) {
    mediaId = builder.addMedia({
      byteSize: prepared.bytes.byteLength,
      description: draft.description,
      fileExtension: ref.extension,
      height: prepared.height,
      mimeType: MIME_TYPES[draft.content.format],
      originalName: `${draft.name}.${ref.extension}`,
      sha256: ref.sha256,
      thumbnailDataUrl: prepared.thumbnail,
      title: draft.title,
      transcription: draft.transcription,
      transcriptionStatus: draft.transcriptionStatus ?? "manual",
      width: prepared.width,
      ...dateToColumns(draft.date ?? null),
    });
    known.set(ref.sha256, mediaId);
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
  /** Distinct files (= `media_items` rows). */
  items: number;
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
  let bytes = 0;
  if (!files) {
    return { bytes, items: 0 };
  }
  const put = async (prepared: Prepared): Promise<void> => {
    if (!(await files.has(prepared.ref))) {
      await files.put(prepared.ref, prepared.bytes);
    }
  };
  for (let start = 0; start < drafts.length; start += BATCH_SIZE) {
    const batch = await Promise.all(
      drafts
        .slice(start, start + BATCH_SIZE)
        .map(async (draft) => await prepare(draft, options))
    );
    await Promise.all(batch.map(put));
    for (const prepared of batch) {
      if (!known.has(prepared.ref.sha256)) {
        bytes += prepared.bytes.byteLength;
      }
      addRows(builder, prepared, known);
    }
    progress(Math.min(1, (start + BATCH_SIZE) / drafts.length));
  }
  return { bytes, items: known.size };
};
