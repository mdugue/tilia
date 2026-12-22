/** Timer functions; injected so tests need no real clock. */
export interface Timers {
  /** Starts a timer and returns the function that cancels it. */
  start: (task: () => void, delayMs: number) => () => void;
}

export interface Flusher {
  /** Marks the state dirty and flushes after the debounce delay. */
  schedule: () => void;
  /** Flushes now if dirty; resolves once everything is written. */
  flush: () => Promise<void>;
  /**
   * Runs `work` after a write that still runs and before the next one. What
   * waits to be written goes on waiting.
   */
  between: <T>(work: () => Promise<T>) => Promise<T>;
}

/**
 * Short on purpose: a batch that is not yet on disk when the page is killed
 * is lost (unload handlers cannot wait for async file IO).
 */
export const DEFAULT_FLUSH_DELAY_MS = 100;

export interface FlusherOptions {
  delayMs?: number;
  /**
   * Counts the delay from the last change instead of the first: for a write
   * so heavy that it should wait until the changes have come to rest.
   */
  restart?: boolean;
  timers?: Timers;
}

const defaultTimers: Timers = {
  start: (task, delayMs) => {
    const timer = setTimeout(task, delayMs);
    return () => {
      clearTimeout(timer);
    };
  },
};

/**
 * Debounced, strictly sequential writer. `write` never runs concurrently
 * with itself; a failed write keeps the state dirty so the next flush retries.
 */
export const createFlusher = (
  write: () => Promise<void>,
  onError: (reason: unknown) => void,
  {
    delayMs = DEFAULT_FLUSH_DELAY_MS,
    restart = false,
    timers = defaultTimers,
  }: FlusherOptions = {}
): Flusher => {
  let dirty = false;
  let cancelTimer: (() => void) | null = null;
  let tail: Promise<void> = Promise.resolve();

  const writeIfDirty = async (): Promise<void> => {
    if (!dirty) {
      return;
    }
    dirty = false;
    try {
      await write();
    } catch (error) {
      dirty = true;
      throw error;
    }
  };

  const between = async <T>(work: () => Promise<T>): Promise<T> => {
    const previous = tail;
    const run = (async (): Promise<T> => {
      await previous;
      return await work();
    })();
    // The chain itself must never reject, or later writes would be skipped.
    tail = (async (): Promise<void> => {
      try {
        await run;
      } catch {
        // Reported to the caller through `run`.
      }
    })();
    return await run;
  };

  const flush = async (): Promise<void> => {
    cancelTimer?.();
    cancelTimer = null;
    await between(writeIfDirty);
  };

  const flushInBackground = async (): Promise<void> => {
    try {
      await flush();
    } catch (error) {
      onError(error);
    }
  };

  const schedule = (): void => {
    dirty = true;
    if (cancelTimer !== null) {
      if (!restart) {
        return;
      }
      cancelTimer();
    }
    cancelTimer = timers.start(() => {
      cancelTimer = null;
      // Errors are routed to `onError`; the promise never rejects.
      void flushInBackground();
    }, delayMs);
  };

  return { between, flush, schedule };
};
