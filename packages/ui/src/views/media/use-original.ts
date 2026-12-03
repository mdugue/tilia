import { detectVideoCodec, hasMediaFile } from "@urahn/core";
import type { MediaItem, VideoCodec } from "@urahn/core";
import { startTransition, useEffect, useState } from "react";

import { useOpenProject } from "../../state/app";
import {
  decodeTextPreview,
  effectiveMimeType,
  kindOfItem,
  shouldAutoLoad,
} from "./logic";
import type { TextPreview } from "./logic";

export type Original =
  /** Too large to read into memory unasked; `load()` starts it. */
  | { status: "deferred" }
  | { status: "loading" }
  | { status: "missing" }
  | {
      status: "ready";
      url: string;
      text: TextPreview | null;
      /** Codec of MP4/MOV videos, `null` if unknown or not a video. */
      codec: VideoCodec | null;
    };

/** Views the bytes without copying when they sit in a plain ArrayBuffer. */
const toBlobPart = (bytes: Uint8Array): Uint8Array<ArrayBuffer> =>
  bytes.buffer instanceof ArrayBuffer
    ? new Uint8Array(bytes.buffer, bytes.byteOffset, bytes.byteLength)
    : new Uint8Array(bytes);

/**
 * Loads the original file as a Blob URL (plus the decoded beginning of text
 * files) and revokes the URL when the item changes or the component
 * unmounts. Nothing is read while `wanted` is false; files above the
 * auto-load limit wait for `load()`.
 */
export const useOriginal = (
  item: MediaItem,
  wanted: boolean
): { original: Original; load: () => void } => {
  const project = useOpenProject();
  const [requested, setRequested] = useState(() => shouldAutoLoad(item));
  const [loaded, setLoaded] = useState<Original>({ status: "loading" });
  const active = wanted && requested;
  const mimeType = effectiveMimeType(item);
  const kind = kindOfItem(item);
  const isText = kind === "text";
  const isVideo = kind === "video";
  const { fileExtension, sha256 } = item;

  useEffect(() => {
    let cancelled = false;
    let url: string | null = null;
    const load = async () => {
      if (!active) {
        return;
      }
      if (!hasMediaFile({ sha256 })) {
        setLoaded({ status: "missing" });
        return;
      }
      // By what the row says, not by a look into the database: a file that
      // was added on a page that is edited has its bytes before its row.
      const bytes = await project.media.get({
        extension: fileExtension,
        sha256,
      });
      if (cancelled) {
        return;
      }
      if (!bytes) {
        setLoaded({ status: "missing" });
        return;
      }
      url = URL.createObjectURL(
        new Blob([toBlobPart(bytes)], { type: mimeType })
      );
      const ready: Original = {
        codec: isVideo ? detectVideoCodec(bytes) : null,
        status: "ready",
        text: isText ? decodeTextPreview(bytes) : null,
        url,
      };
      // After the page has arrived: a file that is read at once would
      // otherwise cut off the way its thumbnail takes here (ADR 009).
      startTransition(() => {
        setLoaded(ready);
      });
    };
    const fail = () => {
      if (!cancelled) {
        setLoaded({ status: "missing" });
      }
    };
    void load().catch(fail);
    return () => {
      cancelled = true;
      if (url) {
        URL.revokeObjectURL(url);
      }
    };
  }, [active, project, fileExtension, sha256, mimeType, isText, isVideo]);

  return {
    load: () => {
      setRequested(true);
    },
    original: requested ? loaded : { status: "deferred" },
  };
};
