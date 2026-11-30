import { describe, expect, test } from "bun:test";

import { createPlaybackDerive } from "../playback";
import type { PlaybackTranscoder } from "../playback";

const VIDEO = new Uint8Array([1, 2, 3]);
const playback = { kind: "playback" };

describe("createPlaybackDerive (web)", () => {
  test("reports unavailable while no transcoder ships", async () => {
    const derive = createPlaybackDerive();
    expect(await derive(VIDEO, "video/quicktime", playback)).toBeNull();
  });

  test("loads the transcoder lazily and only once", async () => {
    const state = { loads: 0, seen: [] as string[] };
    const transcoder: PlaybackTranscoder = {
      transcode: async (bytes, mimeType, options) => {
        state.seen.push(mimeType);
        options.onProgress?.(1);
        return await Promise.resolve(bytes.toReversed());
      },
    };
    const derive = createPlaybackDerive(async () => {
      state.loads += 1;
      return await Promise.resolve(transcoder);
    });
    expect(state.loads).toBe(0);
    const progress: number[] = [];
    const first = await derive(VIDEO, "video/quicktime", {
      kind: "playback",
      options: {
        onProgress: (fraction: number) => {
          progress.push(fraction);
        },
      },
    });
    expect(first).toEqual({
      bytes: new Uint8Array([3, 2, 1]),
      mimeType: "video/mp4",
    });
    await derive(VIDEO, "video/mp4", playback);
    expect(state).toEqual({ loads: 1, seen: ["video/quicktime", "video/mp4"] });
    expect(progress).toEqual([1]);
  });

  test("ignores other derivative kinds and aborted requests", async () => {
    const state = { loads: 0 };
    const derive = createPlaybackDerive(async () => {
      state.loads += 1;
      return await Promise.resolve(null);
    });
    expect(await derive(VIDEO, "image/png", { kind: "enhance" })).toBeNull();
    const controller = new AbortController();
    controller.abort();
    expect(
      await derive(VIDEO, "video/quicktime", {
        kind: "playback",
        options: { signal: controller.signal },
      })
    ).toBeNull();
    expect(state.loads).toBe(0);
  });

  test("retries loading after a failed load", async () => {
    const state = { loads: 0 };
    const derive = createPlaybackDerive(async () => {
      state.loads += 1;
      if (state.loads === 1) {
        throw new Error("offline");
      }
      return await Promise.resolve({
        transcode: async (bytes: Uint8Array) => await Promise.resolve(bytes),
      });
    });
    expect(derive(VIDEO, "video/quicktime", playback)).rejects.toThrow(
      "offline"
    );
    await Promise.resolve();
    expect(await derive(VIDEO, "video/quicktime", playback)).toEqual({
      bytes: VIDEO,
      mimeType: "video/mp4",
    });
  });
});
