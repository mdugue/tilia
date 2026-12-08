import { describe, expect, test } from "bun:test";

import { allocateConnectionId, createWorkerDatabase } from "../database";
import type { WorkerRequest } from "../protocol";
import { createRpcClient } from "../rpc";
import type { RpcClient } from "../rpc";
import { rejectionOf } from "./helpers";

type Listener = (event: { data?: unknown }) => void;

/** A real RPC client over a port that answers from the `results` table. */
const createFakeRpc = (
  results: Partial<Record<WorkerRequest["type"], unknown>> = {},
  failOn?: WorkerRequest["type"]
): { rpc: RpcClient; requests: WorkerRequest[] } => {
  const requests: WorkerRequest[] = [];
  const listeners: Listener[] = [];
  const rpc = createRpcClient({
    addEventListener: (type, listener) => {
      if (type === "message") {
        listeners.push(listener);
      }
    },
    postMessage: ({ id, request }) => {
      requests.push(request);
      const data =
        request.type === failOn
          ? { error: "constraint failed", id, ok: false }
          : { id, ok: true, result: results[request.type] ?? null };
      for (const listener of listeners) {
        listener({ data });
      }
    },
  });
  return { requests, rpc };
};

describe("createWorkerDatabase", () => {
  test("forwards query, batch and export to its connection", async () => {
    const { rpc, requests } = createFakeRpc({
      export: new Uint8Array([7]),
      query: { columns: ["a"], rows: [[1]] },
    });
    const db = createWorkerDatabase(rpc, 5);
    const statement = { params: [1], sql: "SELECT ?" };
    expect(await db.query(statement)).toEqual({ columns: ["a"], rows: [[1]] });
    await db.batch([statement]);
    expect(await db.exportBytes()).toEqual(new Uint8Array([7]));
    expect(requests).toEqual([
      { db: 5, statement, type: "query" },
      { db: 5, statements: [statement], type: "batch" },
      { db: 5, type: "export" },
    ]);
  });

  test("runs afterBatch only for committed batches", async () => {
    let committed = 0;
    const hooks = {
      afterBatch: () => {
        committed += 1;
      },
    };
    const ok = createWorkerDatabase(createFakeRpc().rpc, 1, hooks);
    await ok.batch([]);
    expect(committed).toBe(1);
    const failing = createWorkerDatabase(
      createFakeRpc({}, "batch").rpc,
      2,
      hooks
    );
    expect(await rejectionOf(failing.batch([]))).toContain("constraint failed");
    expect(committed).toBe(1);
  });

  test("close flushes first, closes once and blocks later use", async () => {
    const order: string[] = [];
    const { rpc, requests } = createFakeRpc();
    const db = createWorkerDatabase(rpc, 3, {
      beforeClose: async () => {
        await Promise.resolve();
        order.push("flush");
      },
    });
    await db.close();
    await db.close();
    expect(order).toEqual(["flush"]);
    expect(requests).toEqual([{ db: 3, type: "close" }]);
    expect(await rejectionOf(db.query({ sql: "SELECT 1" }))).toContain(
      "closed"
    );
  });

  test("a failed final flush keeps the connection open for a retry", async () => {
    const { rpc, requests } = createFakeRpc();
    let attempts = 0;
    const db = createWorkerDatabase(rpc, 4, {
      beforeClose: async () => {
        await Promise.resolve();
        attempts += 1;
        if (attempts === 1) {
          throw new Error("folder not writable");
        }
      },
    });
    expect(await rejectionOf(db.close())).toContain("folder not writable");
    expect(requests).toEqual([]);
    await db.close();
    expect(requests).toEqual([{ db: 4, type: "close" }]);
  });

  test("connection ids are positive whole numbers that differ", () => {
    const ids = new Set(Array.from({ length: 100 }, allocateConnectionId));
    expect(ids.size).toBe(100);
    for (const id of ids) {
      expect(Number.isSafeInteger(id) && id > 0).toBe(true);
    }
  });
});
