import { detectVideoCodec, readMedia } from "@tilia/core";
import type { MediaItem, VideoCodec } from "@tilia/core";
import { useEffect, useState } from "react";

import { useOpenProject, useTreeStore } from "../../state/app";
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
  const store = useTreeStore();
  const project = useOpenProject();
  const [requested, setRequested] = useState(() => shouldAutoLoad(item));
  const [loaded, setLoaded] = useState<Original>({ status: "loading" });
  const active = wanted && requested;
  const mimeType = effectiveMimeType(item);
  const kind = kindOfItem(item);
  const isText = kind === "text";
  const isVideo = kind === "video";

  useEffect(() => {
    let cancelled = false;
    let url: string | null = null;
    const load = async () => {
      if (!active) {
        return;
      }
      const file = await readMedia({ files: project.media, store }, item.id);
      if (cancelled) {
        return;
      }
      if (!file) {
        setLoaded({ status: "missing" });
        return;
      }
      url = URL.createObjectURL(
        new Blob([toBlobPart(file.bytes)], { type: mimeType })
      );
      setLoaded({
        codec: isVideo ? detectVideoCodec(file.bytes) : null,
        status: "ready",
        text: isText ? decodeTextPreview(file.bytes) : null,
        url,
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
  }, [active, store, project, item.id, mimeType, isText, isVideo]);

  return {
    load: () => {
      setRequested(true);
    },
    original: requested ? loaded : { status: "deferred" },
  };
};
