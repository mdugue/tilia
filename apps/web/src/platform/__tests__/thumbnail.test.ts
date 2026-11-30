import { describe, expect, test } from "bun:test";

import { projectNameFromFolder } from "../folder";
import {
  createDerivativeAdapter,
  cropToPixels,
  fitWithin,
  pollUntil,
  POSTER_TIMEOUT_MS,
  posterTimeOf,
  seekToPosterFrame,
  thumbnailSourceOf,
  withTimeout,
} from "../thumbnail";
import type { PosterVideo, StartTimer } from "../thumbnail";

describe("fitWithin", () => {
  test("limits the longer edge to 256 px and keeps the aspect ratio", () => {
    expect(fitWithin(4000, 3000)).toEqual({ height: 192, width: 256 });
    expect(fitWithin(600, 2400)).toEqual({ height: 256, width: 64 });
  });

  test("never scales up and never collapses to zero", () => {
    expect(fitWithin(100, 50)).toEqual({ height: 50, width: 100 });
    expect(fitWithin(10_000, 1)).toEqual({ height: 1, width: 256 });
  });
});

describe("cropToPixels", () => {
  test("uses the whole image without a crop", () => {
    expect(cropToPixels(800, 600)).toEqual({
      height: 600,
      width: 800,
      x: 0,
      y: 0,
    });
  });

  test("converts fractions to pixels", () => {
    expect(
      cropToPixels(800, 600, { height: 0.5, width: 0.25, x: 0.5, y: 0.25 })
    ).toEqual({ height: 300, width: 200, x: 400, y: 150 });
  });

  test("clamps a crop that leaves the image", () => {
    expect(
      cropToPixels(100, 100, { height: 2, width: 0.9, x: 0.5, y: -1 })
    ).toEqual({ height: 100, width: 50, x: 50, y: 0 });
    expect(cropToPixels(100, 100, { height: 0, width: 0, x: 1, y: 1 })).toEqual(
      { height: 1, width: 1, x: 99, y: 99 }
    );
  });
});

describe("projectNameFromFolder", () => {
  test("strips the .tilia suffix", () => {
    expect(projectNameFromFolder("Familie Müller.tilia")).toBe(
      "Familie Müller"
    );
    expect(projectNameFromFolder("Archiv.TILIA")).toBe("Archiv");
    expect(projectNameFromFolder("Plain")).toBe("Plain");
    expect(projectNameFromFolder(".tilia")).toBe("Tilia");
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

describe("thumbnail adapter", () => {
  test("returns null for audio and documents without touching browser APIs", async () => {
    const { thumbnail } = createDerivativeAdapter();
    expect(await thumbnail(new Uint8Array([1]), "audio/mpeg")).toBeNull();
    expect(await thumbnail(new Uint8Array([1]), "application/pdf")).toBeNull();
  });

  test("returns null when nothing can decode the bytes", async () => {
    const { thumbnail } = createDerivativeAdapter();
    expect(await thumbnail(new Uint8Array([1]), "image/png")).toBeNull();
    expect(await thumbnail(new Uint8Array([1]), "video/quicktime")).toBeNull();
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
