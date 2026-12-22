import { describe, expect, test } from "bun:test";

import { createFlusher } from "../flusher";
import type { Timers } from "../flusher";

/** Message of the rejection, or `""` when the promise resolves. */
const rejectionOf = async (promise: Promise<unknown>): Promise<string> => {
  try {
    await promise;
  } catch (error) {
    return error instanceof Error ? error.message : String(error);
  }
  return "";
};

const ignore = (): void => {
  // Deliberately does nothing.
};

interface FakeTimers extends Timers {
  fire: () => void;
  pending: () => number;
}

const createFakeTimers = (): FakeTimers => {
  const tasks = new Set<() => void>();
  return {
    fire: () => {
      const due = [...tasks];
      tasks.clear();
      for (const task of due) {
        task();
      }
    },
    pending: () => tasks.size,
    start: (task) => {
      tasks.add(task);
      return () => {
        tasks.delete(task);
      };
    },
  };
};

const DELAY_MS = 10;
const settle = async (): Promise<void> => {
  await Bun.sleep(0);
};

describe("createFlusher", () => {
  test("work between two writes leaves what waits waiting", async () => {
    const timers = createFakeTimers();
    const log: string[] = [];
    const flusher = createFlusher(
      async () => {
        await settle();
        log.push("write");
      },
      ignore,
      { delayMs: DELAY_MS, timers }
    );
    flusher.schedule();
    const running = flusher.flush();
    // The first write has begun; what comes now is for the next one.
    await Promise.resolve();
    await Promise.resolve();
    flusher.schedule();
    const between = flusher.between(async () => {
      await settle();
      log.push("between");
      return "done";
    });
    timers.fire();
    expect(await between).toBe("done");
    expect(log).toEqual(["write", "between"]);
    await running;
    await flusher.flush();
    expect(log).toEqual(["write", "between", "write"]);
  });

  test("work that fails does not hold up the next write", async () => {
    let writes = 0;
    const flusher = createFlusher(async () => {
      writes += 1;
      await Promise.resolve();
    }, ignore);
    const failing = flusher.between(async () => {
      await Promise.resolve();
      throw new Error("refused");
    });
    expect(await rejectionOf(failing)).toBe("refused");
    flusher.schedule();
    await flusher.flush();
    expect(writes).toBe(1);
  });

  test("debounces many batches into one write", async () => {
    const timers = createFakeTimers();
    let writes = 0;
    const flusher = createFlusher(
      async () => {
        await Promise.resolve();
        writes += 1;
      },
      ignore,
      { delayMs: DELAY_MS, timers }
    );
    flusher.schedule();
    flusher.schedule();
    flusher.schedule();
    expect(timers.pending()).toBe(1);
    expect(writes).toBe(0);
    timers.fire();
    await settle();
    expect(writes).toBe(1);
  });

  test("with `restart`, a further change starts the delay anew", async () => {
    const timers = createFakeTimers();
    let started = 0;
    let writes = 0;
    const flusher = createFlusher(
      async () => {
        await Promise.resolve();
        writes += 1;
      },
      ignore,
      {
        delayMs: DELAY_MS,
        restart: true,
        timers: {
          start: (task, delayMs) => {
            started += 1;
            return timers.start(task, delayMs);
          },
        },
      }
    );
    flusher.schedule();
    flusher.schedule();
    expect(started).toBe(2);
    expect(timers.pending()).toBe(1);
    timers.fire();
    await settle();
    expect(writes).toBe(1);
  });

  test("flush writes immediately, cancels the timer and is a no-op when clean", async () => {
    const timers = createFakeTimers();
    let writes = 0;
    const flusher = createFlusher(
      async () => {
        await Promise.resolve();
        writes += 1;
      },
      ignore,
      { delayMs: DELAY_MS, timers }
    );
    await flusher.flush();
    expect(writes).toBe(0);
    flusher.schedule();
    await flusher.flush();
    expect(writes).toBe(1);
    expect(timers.pending()).toBe(0);
    await flusher.flush();
    expect(writes).toBe(1);
  });

  test("never runs two writes at the same time", async () => {
    const timers = createFakeTimers();
    let running = 0;
    let maxRunning = 0;
    let writes = 0;
    const flusher = createFlusher(
      async () => {
        running += 1;
        maxRunning = Math.max(maxRunning, running);
        await Bun.sleep(1);
        running -= 1;
        writes += 1;
      },
      ignore,
      { delayMs: DELAY_MS, timers }
    );
    flusher.schedule();
    const first = flusher.flush();
    // The first write is under way: this change needs a second one.
    await settle();
    flusher.schedule();
    const second = flusher.flush();
    await Promise.all([first, second]);
    expect(maxRunning).toBe(1);
    expect(writes).toBe(2);
  });

  test("a failed write stays dirty, is reported and retried", async () => {
    const timers = createFakeTimers();
    const errors: unknown[] = [];
    let attempts = 0;
    const flusher = createFlusher(
      async () => {
        await Promise.resolve();
        attempts += 1;
        if (attempts === 1) {
          throw new Error("disk full");
        }
      },
      (error) => {
        errors.push(error);
      },
      { delayMs: DELAY_MS, timers }
    );
    flusher.schedule();
    timers.fire();
    await settle();
    expect(errors).toHaveLength(1);
    await flusher.flush();
    expect(attempts).toBe(2);
    await flusher.flush();
    expect(attempts).toBe(2);
  });

  test("flush rejects when the write fails", async () => {
    const flusher = createFlusher(
      async () => {
        await Promise.resolve();
        throw new Error("no permission");
      },
      ignore,
      { delayMs: DELAY_MS, timers: createFakeTimers() }
    );
    flusher.schedule();
    expect(await rejectionOf(flusher.flush())).toContain("no permission");
  });
});
