import { describe, expect, test } from "bun:test";

import {
  computeThumbnailGeometry,
  createThumbnail,
  pollUntil,
  POSTER_TIMEOUT_MS,
  posterTimeOf,
  seekToPosterFrame,
  thumbnailEncodings,
  thumbnailSourceOf,
  withTimeout,
} from "../thumbnail";
import type { PosterVideo, StartTimer } from "../thumbnail";

describe("thumbnail geometry", () => {
  test("scales the longer edge down to 256px", () => {
    expect(computeThumbnailGeometry(4000, 3000)).toEqual({
      height: 192,
      sourceHeight: 3000,
      sourceWidth: 4000,
      sourceX: 0,
      sourceY: 0,
      width: 256,
    });
    expect(computeThumbnailGeometry(1000, 2000)).toMatchObject({
      height: 256,
      width: 128,
    });
  });

  test("never scales small images up", () => {
    expect(computeThumbnailGeometry(100, 50)).toMatchObject({
      height: 50,
      width: 100,
    });
  });

  test("applies the crop rectangle given as fractions", () => {
    const crop = { height: 0.5, width: 0.25, x: 0.5, y: 0.25 };
    expect(computeThumbnailGeometry(2000, 1000, crop)).toEqual({
      height: 256,
      sourceHeight: 500,
      sourceWidth: 500,
      sourceX: 1000,
      sourceY: 250,
      width: 256,
    });
  });

  test("clamps crops that leave the image", () => {
    const crop = { height: 2, width: 2, x: 0.9, y: -1 };
    expect(computeThumbnailGeometry(1000, 1000, crop)).toMatchObject({
      sourceHeight: 1000,
      sourceWidth: 100,
      sourceX: 900,
      sourceY: 0,
    });
    const empty = { height: 0, width: 0, x: 1, y: 1 };
    expect(computeThumbnailGeometry(10, 10, empty)).toMatchObject({
      height: 1,
      sourceHeight: 1,
      sourceWidth: 1,
      sourceX: 9,
      sourceY: 9,
      width: 1,
    });
  });
});

describe("thumbnail encoding", () => {
  test("prefers WebP, then JPEG for photos and PNG otherwise", () => {
    expect(thumbnailEncodings("image/jpeg").map(({ type }) => type)).toEqual([
      "image/webp",
      "image/jpeg",
    ]);
    expect(thumbnailEncodings("image/png").map(({ type }) => type)).toEqual([
      "image/webp",
      "image/png",
    ]);
  });

  test("encodes video poster frames like photos", () => {
    expect(
      thumbnailEncodings("video/quicktime").map(({ type }) => type)
    ).toEqual(["image/webp", "image/jpeg"]);
  });

  test("returns null for audio and documents without touching browser APIs", async () => {
    expect(await createThumbnail(new Uint8Array([1]), "audio/mpeg")).toBeNull();
    expect(
      await createThumbnail(new Uint8Array([1]), "application/pdf")
    ).toBeNull();
  });

  test("returns null when nothing can decode the bytes", async () => {
    expect(await createThumbnail(new Uint8Array([1]), "image/png")).toBeNull();
    expect(
      await createThumbnail(new Uint8Array([1]), "video/quicktime")
    ).toBeNull();
  });
});

/** Minimal stand-in for `HTMLVideoElement`; events are fired by the test. */
const createFakeVideo = (initial: {
  duration?: number;
  width?: number;
  height?: number;
}) => {
  const listeners = new Map<string, Set<() => void>>();
  const seeks: number[] = [];
  const state = { position: 0, readyState: 0 };
  const video: PosterVideo & { emit: (type: string) => void } = {
    addEventListener: (type, listener) => {
      const set = listeners.get(type) ?? new Set();
      set.add(listener);
      listeners.set(type, set);
    },
    get currentTime() {
      return state.position;
    },
    set currentTime(value: number) {
      state.position = value;
      seeks.push(value);
    },
    duration: initial.duration ?? Number.NaN,
    emit: (type) => {
      for (const listener of listeners.get(type) ?? []) {
        listener();
      }
    },
    get readyState() {
      return state.readyState;
    },
    removeEventListener: (type, listener) => {
      listeners.get(type)?.delete(listener);
    },
    videoHeight: initial.height ?? 0,
    videoWidth: initial.width ?? 0,
  };
  const pending = () =>
    [...listeners.values()].reduce((sum, set) => sum + set.size, 0);
  return { pending, seeks, state, video };
};

const tick = async () => {
  await Promise.resolve();
  await Promise.resolve();
};

describe("thumbnail source routing", () => {
  test("decodes images and videos, nothing else", () => {
    expect(thumbnailSourceOf("image/jpeg")).toBe("image");
    expect(thumbnailSourceOf("image/svg+xml")).toBe("image");
    expect(thumbnailSourceOf("Video/QuickTime")).toBe("video");
    expect(thumbnailSourceOf("video/mp4")).toBe("video");
    expect(thumbnailSourceOf("audio/mpeg")).toBe("none");
    expect(thumbnailSourceOf("application/pdf")).toBe("none");
    expect(thumbnailSourceOf("application/octet-stream")).toBe("none");
  });
});

describe("posterTimeOf", () => {
  test("is 10 % of the duration, capped at one second", () => {
    expect(posterTimeOf(4)).toBeCloseTo(0.4);
    expect(posterTimeOf(10)).toBe(1);
    expect(posterTimeOf(3600)).toBe(1);
  });

  test("is the first frame when the duration is unknown", () => {
    expect(posterTimeOf(Number.NaN)).toBe(0);
    expect(posterTimeOf(Number.POSITIVE_INFINITY)).toBe(0);
    expect(posterTimeOf(0)).toBe(0);
  });
});

describe("seekToPosterFrame", () => {
  test("seeks after the metadata and reports the intrinsic size", async () => {
    const { pending, seeks, state, video } = createFakeVideo({
      duration: 5,
      height: 1080,
      width: 1920,
    });
    const result = seekToPosterFrame(video);
    await tick();
    expect(seeks).toEqual([]);
    state.readyState = 1;
    video.emit("loadedmetadata");
    await tick();
    expect(seeks).toEqual([0.5]);
    video.emit("seeked");
    await tick();
    state.readyState = 2;
    video.emit("loadeddata");
    expect(await result).toEqual({ height: 1080, width: 1920 });
    expect(pending()).toBe(0);
  });

  test("does not wait for events that already happened", async () => {
    const { seeks, state, video } = createFakeVideo({
      duration: 60,
      height: 480,
      width: 640,
    });
    state.readyState = 4;
    const result = seekToPosterFrame(video);
    await tick();
    expect(seeks).toEqual([1]);
    video.emit("seeked");
    expect(await result).toEqual({ height: 480, width: 640 });
  });

  test("gives up when the engine reports an error", async () => {
    const undecodable = createFakeVideo({});
    const failed = seekToPosterFrame(undecodable.video);
    undecodable.video.emit("error");
    expect(await failed).toBeNull();
    expect(undecodable.pending()).toBe(0);

    const broken = createFakeVideo({ duration: 5, height: 10, width: 10 });
    broken.state.readyState = 1;
    const seeking = seekToPosterFrame(broken.video);
    await tick();
    broken.video.emit("error");
    expect(await seeking).toBeNull();
  });

  test("returns null for a file without a picture", async () => {
    const { seeks, state, video } = createFakeVideo({ duration: 5 });
    state.readyState = 1;
    expect(await seekToPosterFrame(video)).toBeNull();
    expect(seeks).toEqual([]);
  });
});

const createFakeTimer = () => {
  const timer = { cancelled: false, fire: () => {}, ms: 0 };
  const start: StartTimer = (callback, ms) => {
    timer.fire = callback;
    timer.ms = ms;
    return () => {
      timer.cancelled = true;
    };
  };
  return { start, timer };
};

describe("withTimeout", () => {
  test("passes the result through and cancels the timer", async () => {
    const { start, timer } = createFakeTimer();
    expect(await withTimeout(Promise.resolve("frame"), 5000, start)).toBe(
      "frame"
    );
    expect(timer.ms).toBe(5000);
    expect(timer.cancelled).toBe(true);
  });

  test("resolves to null when the work never settles", async () => {
    const { start, timer } = createFakeTimer();
    const stalled = createFakeVideo({});
    const result = withTimeout(
      seekToPosterFrame(stalled.video),
      POSTER_TIMEOUT_MS,
      start
    );
    await tick();
    timer.fire();
    expect(await result).toBeNull();
    expect(timer.ms).toBe(POSTER_TIMEOUT_MS);
  });
});

describe("pollUntil", () => {
  test("stops as soon as the check holds", async () => {
    const state = { checks: 0, pauses: 0 };
    const done = await pollUntil(
      () => {
        state.checks += 1;
        return state.checks === 3;
      },
      10,
      async () => {
        state.pauses += 1;
        await Promise.resolve();
      }
    );
    expect(done).toBe(true);
    expect(state).toEqual({ checks: 3, pauses: 2 });
  });

  test("gives up after the allowed attempts", async () => {
    const state = { pauses: 0 };
    const done = await pollUntil(
      () => false,
      4,
      async () => {
        state.pauses += 1;
        await Promise.resolve();
      }
    );
    expect(done).toBe(false);
    expect(state.pauses).toBe(4);
  });
});
