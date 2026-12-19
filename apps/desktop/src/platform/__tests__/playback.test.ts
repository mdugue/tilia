import { describe, expect, test } from "bun:test";

import type { Invoke } from "../deps";
import { createPlaybackDerive } from "../playback";

const VIDEO = new Uint8Array([1, 2, 3]);
const CONVERTED = new Uint8Array([7, 7]);

interface Call {
  command: string;
  args: unknown;
  headers?: Record<string, string>;
}

const createFakeInvoke = (
  convert: (calls: Call[]) => Promise<unknown>
): { calls: Call[]; invoke: Invoke } => {
  const calls: Call[] = [];
  const invoke: Invoke = async (command, args, options) => {
    calls.push({ args, command, headers: options?.headers });
    if (command === "playback_convert") {
      return await convert(calls);
    }
    return command === "playback_progress" ? 40 : null;
  };
  return { calls, invoke };
};

const pause = async (ms: number) => {
  const { promise, resolve } = Promise.withResolvers<null>();
  setTimeout(() => {
    resolve(null);
  }, ms);
  await promise;
};

describe("createPlaybackDerive (desktop)", () => {
  test("sends the bytes raw with a job id and the file extension", async () => {
    const { calls, invoke } = createFakeInvoke(
      async () => await Promise.resolve(CONVERTED.buffer)
    );
    const derive = createPlaybackDerive(invoke);
    const result = await derive(VIDEO, "video/quicktime", {
      kind: "playback",
    });
    expect(result).toEqual({ bytes: CONVERTED, mimeType: "video/mp4" });
    expect(calls).toHaveLength(1);
    expect(calls[0]?.args).toBe(VIDEO);
    expect(calls[0]?.headers?.["x-urahn-extension"]).toBe("mov");
    expect(calls[0]?.headers?.["x-urahn-job"]).toMatch(/^[0-9a-f-]{36}$/u);
  });

  test("polls the progress while the conversion runs", async () => {
    const { calls, invoke } = createFakeInvoke(async () => {
      await pause(30);
      return CONVERTED;
    });
    const progress: number[] = [];
    const derive = createPlaybackDerive(invoke, 5);
    await derive(VIDEO, "video/mp4", {
      kind: "playback",
      options: {
        onProgress: (fraction: number) => {
          progress.push(fraction);
        },
      },
    });
    expect(progress.length).toBeGreaterThan(0);
    expect(progress[0]).toBe(0.4);
    const polls = calls.filter((call) => call.command === "playback_progress");
    const { length } = polls;
    await pause(20);
    // The timer stops with the conversion.
    expect(
      calls.filter((call) => call.command === "playback_progress")
    ).toHaveLength(length);
  });

  test("maps 'unavailable' and 'cancelled' to null, other errors throw", async () => {
    const unavailable = createFakeInvoke(
      async () => await Promise.reject(new Error("unavailable"))
    );
    expect(
      await createPlaybackDerive(unavailable.invoke)(VIDEO, "video/mp4", {
        kind: "playback",
      })
    ).toBeNull();
    // Tauri rejects with the plain string of the Rust `Err`.
    const cancelled = createFakeInvoke(
      // oxlint-disable-next-line prefer-promise-reject-errors -- mirrors Tauri, which rejects with a string
      async () => await Promise.reject("cancelled")
    );
    expect(
      await createPlaybackDerive(cancelled.invoke)(VIDEO, "video/mp4", {
        kind: "playback",
      })
    ).toBeNull();
    const failing = createFakeInvoke(
      async () => await Promise.reject(new Error("the converter failed"))
    );
    await expect(
      createPlaybackDerive(failing.invoke)(VIDEO, "video/mp4", {
        kind: "playback",
      })
    ).rejects.toThrow("the converter failed");
  });

  test("forwards an abort to the Rust job", async () => {
    const controller = new AbortController();
    const { calls, invoke } = createFakeInvoke(async (seen) => {
      controller.abort();
      await pause(5);
      const wasCancelled = seen.some(
        (call) => call.command === "playback_cancel"
      );
      if (wasCancelled) {
        throw new Error("cancelled");
      }
      return CONVERTED;
    });
    const result = await createPlaybackDerive(invoke)(VIDEO, "video/mp4", {
      kind: "playback",
      options: { signal: controller.signal },
    });
    expect(result).toBeNull();
    const cancel = calls.find((call) => call.command === "playback_cancel");
    expect(cancel?.args).toEqual({
      job: calls[0]?.headers?.["x-urahn-job"] ?? "",
    });
  });

  test("ignores other derivative kinds", async () => {
    const { calls, invoke } = createFakeInvoke(
      async () => await Promise.resolve(CONVERTED)
    );
    expect(
      await createPlaybackDerive(invoke)(VIDEO, "image/png", {
        kind: "enhance",
      })
    ).toBeNull();
    expect(calls).toHaveLength(0);
  });
});
