import { describe, expect, test } from "bun:test";

import type { RequestEnvelope, ResponseEnvelope } from "../protocol";
import { createRpcClient } from "../rpc";
import type { WorkerPort } from "../rpc";
import { errorOf, rejectionOf } from "./helpers";

type Listener = (event: { data?: unknown; message?: string }) => void;

interface FakePort extends WorkerPort {
  sent: RequestEnvelope[];
  transfers: Transferable[][];
  reply: (response: ResponseEnvelope | Record<string, unknown>) => void;
  fail: (message: string) => void;
}

const createFakePort = (): FakePort => {
  const listeners: Record<string, Listener[]> = { error: [], message: [] };
  const sent: RequestEnvelope[] = [];
  const transfers: Transferable[][] = [];
  return {
    addEventListener: (type, listener) => {
      listeners[type]?.push(listener);
    },
    fail: (message) => {
      for (const listener of listeners.error ?? []) {
        listener({ message });
      }
    },
    postMessage: (message, transfer) => {
      sent.push(message);
      transfers.push(transfer);
    },
    reply: (response) => {
      for (const listener of listeners.message ?? []) {
        listener({ data: response });
      }
    },
    sent,
    transfers,
  };
};

const QUERY = {
  db: 1,
  statement: { sql: "SELECT 1" },
  type: "query",
} as const;

describe("createRpcClient", () => {
  test("sends requests with increasing ids", async () => {
    const port = createFakePort();
    const rpc = createRpcClient(port);
    const first = rpc.call({ type: "init" });
    const second = rpc.call(QUERY);
    expect(port.sent.map((envelope) => envelope.id)).toEqual([1, 2]);
    expect(port.sent[1]?.request).toEqual(QUERY);
    port.reply({ id: 2, ok: true, result: { columns: ["1"], rows: [[1]] } });
    port.reply({
      id: 1,
      ok: true,
      result: { persistence: "opfs", reason: "" },
    });
    expect(await first).toEqual({ persistence: "opfs", reason: "" });
    expect(await second).toEqual({ columns: ["1"], rows: [[1]] });
    expect(rpc.pendingCount()).toBe(0);
  });

  test("matches out-of-order responses by id", async () => {
    const port = createFakePort();
    const rpc = createRpcClient(port);
    const calls = [1, 2, 3].map(
      async (db) => await rpc.call({ db, type: "export" })
    );
    for (const id of [3, 1, 2]) {
      port.reply({ id, ok: true, result: new Uint8Array([id]) });
    }
    const results = await Promise.all(calls);
    expect(results.map((bytes) => bytes[0])).toEqual([1, 2, 3]);
  });

  test("rejects with the worker's error message", async () => {
    const port = createFakePort();
    const rpc = createRpcClient(port);
    const call = rpc.call({ db: 1, statements: [], type: "batch" });
    port.reply({ error: "UNIQUE constraint failed: t.x", id: 1, ok: false });
    expect(await rejectionOf(call)).toContain("UNIQUE constraint failed: t.x");
    expect(rpc.pendingCount()).toBe(0);
  });

  test("keeps the kind of the worker's error and where it was thrown", async () => {
    const port = createFakePort();
    const rpc = createRpcClient(port);
    const call = rpc.call({ path: ["a", "b.jpg"], type: "readFile" });
    const frame =
      "    at readFile (https://app.urahn.app/assets/sqlite.worker-1.js:4:2)";
    port.reply({
      error: "A requested file could not be found.",
      frames: [frame],
      id: 1,
      name: "NotFoundError",
      ok: false,
    });
    const error = await errorOf(call);
    expect(error.name).toBe("NotFoundError");
    expect(error.message).toBe("A requested file could not be found.");
    expect(error.stack?.split("\n")[1]).toBe(frame);
  });

  test("a name that is not a class name stays Error", async () => {
    const port = createFakePort();
    const rpc = createRpcClient(port);
    const call = rpc.call({ db: 1, type: "close" });
    port.reply({ error: "x", id: 1, name: "Sabine Wolf", ok: false });
    const error = await errorOf(call);
    expect(error.name).toBe("Error");
  });

  test("ignores unknown ids, duplicates and foreign messages", async () => {
    const port = createFakePort();
    const rpc = createRpcClient(port);
    const call = rpc.call({ db: 7, type: "close" });
    port.reply({ id: 99, ok: true, result: "stray" });
    port.reply({ hello: "world" });
    expect(rpc.pendingCount()).toBe(1);
    port.reply({ id: 1, ok: true, result: null });
    port.reply({ error: "late duplicate", id: 1, ok: false });
    expect(await call).toBeNull();
  });

  test("a worker error rejects everything that is pending", async () => {
    const port = createFakePort();
    const rpc = createRpcClient(port);
    const first = rpc.call({ type: "init" });
    const second = rpc.call(QUERY);
    const settled = Promise.allSettled([first, second]);
    port.fail("out of memory");
    const outcomes = await settled;
    const reasons = outcomes.map((result) =>
      result.status === "rejected" ? String(result.reason) : "resolved"
    );
    expect(reasons).toEqual([
      "DatabaseWorkerError: Database worker failed: out of memory",
      "DatabaseWorkerError: Database worker failed: out of memory",
    ]);
    expect(rpc.pendingCount()).toBe(0);
  });

  test("passes transferables through and survives postMessage throwing", async () => {
    const port = createFakePort();
    const rpc = createRpcClient(port);
    const bytes = new Uint8Array([1, 2, 3]);
    const call = rpc.call({ bytes, file: "/a", type: "import" }, [
      bytes.buffer,
    ]);
    expect(port.transfers[0]).toEqual([bytes.buffer]);
    port.reply({ id: 1, ok: true, result: null });
    await call;

    const broken: WorkerPort = {
      addEventListener: () => {
        // No events needed.
      },
      postMessage: () => {
        throw new Error("DataCloneError");
      },
    };
    const failing = createRpcClient(broken);
    expect(await rejectionOf(failing.call({ type: "init" }))).toContain(
      "DataCloneError"
    );
    expect(failing.pendingCount()).toBe(0);
  });
});
