import {
  extensionOfMimeType,
  PLAYBACK_DERIVATIVE,
  readPlaybackOptions,
} from "@urahn/core";
import type { MediaDerivativeAdapter } from "@urahn/core";

import type { Invoke } from "./deps";

const PLAYBACK_MIME = "video/mp4";
const FALLBACK_EXTENSION = "mov";
const PERCENT = 100;
const PROGRESS_POLL_MS = 400;
/** Error strings of the Rust side (`src-tauri/src/playback.rs`). */
const UNAVAILABLE = "unavailable";
const CANCELLED = "cancelled";

const messageOf = (error: unknown): string =>
  error instanceof Error ? error.message : String(error);

const toBytes = (value: unknown): Uint8Array | null => {
  if (value instanceof Uint8Array) {
    return value;
  }
  if (value instanceof ArrayBuffer) {
    return new Uint8Array(value);
  }
  return Array.isArray(value) ? Uint8Array.from(value) : null;
};

/**
 * `MediaDerivativeAdapter.derive` for the desktop app: the `playback` kind
 * is converted to H.264/AAC by the Rust command `playback_convert`
 * (`avconvert` on macOS, `ffmpeg` from PATH elsewhere). `null` when the
 * machine has no converter or the conversion was cancelled.
 */
export const createPlaybackDerive =
  (
    invoke: Invoke,
    pollMs: number = PROGRESS_POLL_MS
  ): NonNullable<MediaDerivativeAdapter["derive"]> =>
  async (bytes, mimeType, operation) => {
    if (operation.kind !== PLAYBACK_DERIVATIVE) {
      return null;
    }
    const { onProgress, signal } = readPlaybackOptions(operation.options);
    if (signal?.aborted) {
      return null;
    }
    const job = crypto.randomUUID();
    const cancel = () => {
      void invoke("playback_cancel", { job });
    };
    const reportProgress = async () => {
      const percent = await invoke("playback_progress", { job });
      if (typeof percent === "number") {
        onProgress?.(percent / PERCENT);
      }
    };
    const poll = onProgress
      ? setInterval(() => {
          void reportProgress();
        }, pollMs)
      : null;
    signal?.addEventListener("abort", cancel);
    try {
      const converted = toBytes(
        await invoke("playback_convert", bytes, {
          headers: {
            "x-urahn-extension":
              extensionOfMimeType(mimeType) ?? FALLBACK_EXTENSION,
            "x-urahn-job": job,
          },
        })
      );
      return converted ? { bytes: converted, mimeType: PLAYBACK_MIME } : null;
    } catch (error) {
      const message = messageOf(error);
      if (message === UNAVAILABLE || message === CANCELLED) {
        return null;
      }
      throw new Error(message, { cause: error });
    } finally {
      signal?.removeEventListener("abort", cancel);
      if (poll !== null) {
        clearInterval(poll);
      }
    }
  };
