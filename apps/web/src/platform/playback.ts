import { PLAYBACK_DERIVATIVE, readPlaybackOptions } from "@urahn/core";
import type {
  MediaDerivativeAdapter,
  PlaybackDeriveOptions,
} from "@urahn/core";

const PLAYBACK_MIME = "video/mp4";

/**
 * A video converter running inside the browser (in practice FFmpeg compiled
 * to WebAssembly). It turns any video it can read into an H.264/AAC MP4 and
 * resolves to `null` when it cannot convert the file or was aborted.
 */
export interface PlaybackTranscoder {
  transcode: (
    bytes: Uint8Array,
    mimeType: string,
    options: PlaybackDeriveOptions
  ) => Promise<Uint8Array | null>;
}

/**
 * Fetches and instantiates the converter. It is called on the first
 * conversion only — never at start-up — so its (large) code stays out of
 * the initial bundle and the service-worker precache. `null`: none exists.
 */
export type LoadPlaybackTranscoder = () => Promise<PlaybackTranscoder | null>;

const noTranscoder: LoadPlaybackTranscoder = async () =>
  await Promise.resolve(null);

/**
 * `MediaDerivativeAdapter.derive` for the web app. Only the `playback` kind
 * is handled; `null` tells the UI that no conversion is available here.
 * The transcoder is loaded once, on demand; a failed load is retried on the
 * next conversion.
 */
export const createPlaybackDerive = (
  load: LoadPlaybackTranscoder = noTranscoder
): NonNullable<MediaDerivativeAdapter["derive"]> => {
  let loading: Promise<PlaybackTranscoder | null> | null = null;
  const transcoder = async (): Promise<PlaybackTranscoder | null> => {
    loading ??= load();
    try {
      return await loading;
    } catch (error) {
      loading = null;
      throw error;
    }
  };
  return async (bytes, mimeType, operation) => {
    if (operation.kind !== PLAYBACK_DERIVATIVE) {
      return null;
    }
    const options = readPlaybackOptions(operation.options);
    if (options.signal?.aborted) {
      return null;
    }
    const loaded = await transcoder();
    const converted = await loaded?.transcode(bytes, mimeType, options);
    return converted ? { bytes: converted, mimeType: PLAYBACK_MIME } : null;
  };
};
