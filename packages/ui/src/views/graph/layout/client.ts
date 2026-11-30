import type { ElkNode } from "elkjs/lib/elk-api";

import { LayoutCancelledError } from "./errors";
import type { LayoutRequest, LayoutResponse } from "./worker-protocol";

export interface LayoutOutcome {
  graph: ElkNode;
  /** Time ELK needed inside the worker. */
  elapsedMs: number;
}

/** The slice of `Worker` the client needs; lets tests pass a fake. */
export interface LayoutWorker {
  postMessage: (message: LayoutRequest) => void;
  terminate: () => void;
}

/** What the client wants to hear from its worker. */
export interface LayoutWorkerHandlers {
  onResponse: (response: LayoutResponse) => void;
  onCrash: (message: string) => void;
}

export type LayoutWorkerFactory = (
  handlers: LayoutWorkerHandlers
) => LayoutWorker;

interface Pending {
  id: number;
  graph: ElkNode;
  resolve: (outcome: LayoutOutcome) => void;
  reject: (error: Error) => void;
}

export const createElkWorker: LayoutWorkerFactory = (handlers) => {
  const worker = new Worker(new URL("elk.worker.ts", import.meta.url), {
    type: "module",
  });
  worker.addEventListener("message", (event: MessageEvent<LayoutResponse>) => {
    handlers.onResponse(event.data);
  });
  worker.addEventListener("error", (event) => {
    handlers.onCrash(event.message);
  });
  return worker;
};

const toError = (error: unknown): Error =>
  error instanceof Error ? error : new Error(String(error));

/**
 * Runs ELK off the main thread. One request is in flight at a time; while
 * the worker is busy only the latest request is kept, older ones reject
 * with `LayoutCancelledError` and never reach ELK.
 */
export class LayoutClient {
  private readonly createWorker: LayoutWorkerFactory;
  private worker: LayoutWorker | null = null;
  private nextId = 1;
  private running: Pending | null = null;
  private waiting: Pending | null = null;

  constructor(createWorker: LayoutWorkerFactory = createElkWorker) {
    this.createWorker = createWorker;
  }

  async layout(graph: ElkNode): Promise<LayoutOutcome> {
    // oxlint-disable-next-line promise/avoid-new -- bridges the worker's message protocol to a promise
    return await new Promise<LayoutOutcome>((resolve, reject) => {
      const pending: Pending = { graph, id: this.nextId, reject, resolve };
      this.nextId += 1;
      if (this.running) {
        this.waiting?.reject(new LayoutCancelledError());
        this.waiting = pending;
      } else {
        this.start(pending);
      }
    });
  }

  /** Stops the worker; open requests reject as cancelled. */
  dispose(): void {
    this.failAll(new LayoutCancelledError());
  }

  private start(pending: Pending): void {
    this.running = pending;
    try {
      this.worker ??= this.createWorker({
        onCrash: (message) => {
          this.failAll(new Error(message || "The layout worker failed"));
        },
        onResponse: (response) => {
          this.settle(response);
        },
      });
      // oxlint-disable-next-line unicorn/require-post-message-target-origin -- Worker.postMessage has no target origin
      this.worker.postMessage({ graph: pending.graph, id: pending.id });
    } catch (error) {
      this.failAll(toError(error));
    }
  }

  private settle(response: LayoutResponse): void {
    const done = this.running;
    if (done?.id !== response.id) {
      return;
    }
    this.running = null;
    const next = this.waiting;
    this.waiting = null;
    if (next) {
      // A newer request arrived meanwhile: this result is stale.
      done.reject(new LayoutCancelledError());
      this.start(next);
    } else if (response.ok) {
      done.resolve({ elapsedMs: response.elapsedMs, graph: response.graph });
    } else {
      done.reject(new Error(response.message));
    }
  }

  private failAll(error: Error): void {
    this.running?.reject(error);
    this.waiting?.reject(error);
    this.running = null;
    this.waiting = null;
    this.worker?.terminate();
    this.worker = null;
  }
}
