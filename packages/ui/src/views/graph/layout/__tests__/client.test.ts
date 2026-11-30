import { describe, expect, test } from "bun:test";

import type { ElkNode } from "elkjs/lib/elk-api";

import { LayoutClient } from "../client";
import type {
  LayoutOutcome,
  LayoutWorker,
  LayoutWorkerHandlers,
} from "../client";
import { LayoutCancelledError } from "../errors";
import type { LayoutRequest, LayoutResponse } from "../worker-protocol";

/** A worker that answers only when the test tells it to. */
class FakeWorker implements LayoutWorker {
  received: LayoutRequest[] = [];
  terminated = false;
  private readonly handlers: LayoutWorkerHandlers;

  constructor(handlers: LayoutWorkerHandlers) {
    this.handlers = handlers;
  }

  postMessage(message: LayoutRequest): void {
    this.received.push(message);
  }

  terminate(): void {
    this.terminated = true;
  }

  reply(response: LayoutResponse): void {
    this.handlers.onResponse(response);
  }

  crash(message: string): void {
    this.handlers.onCrash(message);
  }

  answer(index: number): void {
    const request = this.received[index];
    if (request) {
      this.reply({
        elapsedMs: 1,
        graph: request.graph,
        id: request.id,
        ok: true,
      });
    }
  }
}

/** The error a promise rejects with, or `null` when it resolves. */
const rejection = async (pending: Promise<LayoutOutcome>): Promise<unknown> => {
  try {
    await pending;
    return null;
  } catch (error) {
    return error;
  }
};

const resultId = async (pending: Promise<LayoutOutcome>): Promise<string> => {
  const outcome = await pending;
  return outcome.graph.id;
};

const graph = (id: string): ElkNode => ({ id });

const setup = () => {
  const workers: FakeWorker[] = [];
  const client = new LayoutClient((handlers) => {
    const worker = new FakeWorker(handlers);
    workers.push(worker);
    return worker;
  });
  return { client, workers };
};

describe("LayoutClient", () => {
  test("resolves with the worker's result", async () => {
    const { client, workers } = setup();
    const pending = client.layout(graph("a"));
    workers[0]?.answer(0);
    expect(await resultId(pending)).toBe("a");
  });

  test("applies only the latest request and never sends superseded ones", async () => {
    const { client, workers } = setup();
    const first = client.layout(graph("a"));
    const second = client.layout(graph("b"));
    const third = client.layout(graph("c"));
    const [worker] = workers;
    // One request in flight; "b" was dropped before it reached ELK.
    expect(worker?.received.map((request) => request.graph.id)).toEqual(["a"]);
    expect(await rejection(second)).toBeInstanceOf(LayoutCancelledError);
    worker?.answer(0);
    expect(await rejection(first)).toBeInstanceOf(LayoutCancelledError);
    expect(worker?.received.map((request) => request.graph.id)).toEqual([
      "a",
      "c",
    ]);
    worker?.answer(1);
    expect(await resultId(third)).toBe("c");
    expect(workers).toHaveLength(1);
  });

  test("ignores answers that belong to no running request", async () => {
    const { client, workers } = setup();
    const pending = client.layout(graph("a"));
    workers[0]?.reply({
      elapsedMs: 1,
      graph: graph("stale"),
      id: 999,
      ok: true,
    });
    workers[0]?.answer(0);
    expect(await resultId(pending)).toBe("a");
  });

  test("rejects when ELK reports an error", async () => {
    const { client, workers } = setup();
    const pending = client.layout(graph("a"));
    workers[0]?.reply({ id: 1, message: "bad option", ok: false });
    expect(await rejection(pending)).toHaveProperty("message", "bad option");
  });

  test("rejects when the worker cannot be created, and recovers", async () => {
    let broken = true;
    const workers: FakeWorker[] = [];
    const client = new LayoutClient((handlers) => {
      if (broken) {
        throw new Error("no workers here");
      }
      const worker = new FakeWorker(handlers);
      workers.push(worker);
      return worker;
    });
    expect(await rejection(client.layout(graph("a")))).toHaveProperty(
      "message",
      "no workers here"
    );
    broken = false;
    const retry = client.layout(graph("b"));
    workers[0]?.answer(0);
    expect(await resultId(retry)).toBe("b");
  });

  test("rejects open requests and replaces the worker after a crash", async () => {
    const { client, workers } = setup();
    const pending = client.layout(graph("a"));
    workers[0]?.crash("boom");
    expect(await rejection(pending)).toHaveProperty("message", "boom");
    expect(workers[0]?.terminated).toBe(true);
    const retry = client.layout(graph("b"));
    workers[1]?.answer(0);
    expect(await resultId(retry)).toBe("b");
  });

  test("cancels open requests on dispose", async () => {
    const { client, workers } = setup();
    const pending = client.layout(graph("a"));
    client.dispose();
    expect(await rejection(pending)).toBeInstanceOf(LayoutCancelledError);
    expect(workers[0]?.terminated).toBe(true);
  });
});
