import { KnownProblemError } from "@urahn/core";
import type { ProblemCode, SqlStatement } from "@urahn/core";

import { partsToSend } from "./parts";
import { STATUS } from "./protocol";
import type { TreeEntry, TreesRequest, TreeState } from "./protocol";

type Request = (url: string, init: RequestInit) => Promise<Response>;

/** Everything the browser asks the server for its trees. */
export interface TreesApi {
  list: () => Promise<TreeEntry[]>;
  create: (name: string) => Promise<string>;
  fill: (id: string, statements: SqlStatement[]) => Promise<void>;
  finish: (id: string) => Promise<void>;
  read: (id: string) => Promise<TreeState>;
  revision: (id: string) => Promise<number>;
  /** Returns the new revision; fails with "changed-elsewhere". */
  write: (
    id: string,
    revision: number,
    statements: SqlStatement[]
  ) => Promise<number>;
  rename: (id: string, name: string) => Promise<void>;
  remove: (id: string) => Promise<void>;
}

const PROBLEMS: Partial<Record<number, ProblemCode>> = {
  [STATUS.changedElsewhere]: "changed-elsewhere",
  [STATUS.notFound]: "project-not-here",
  [STATUS.signedOut]: "signed-out",
};

const pack = async (body: TreesRequest): Promise<Blob> =>
  await new Response(
    new Blob([JSON.stringify(body)])
      .stream()
      .pipeThrough(new CompressionStream("gzip"))
  ).blob();

export const createTreesApi = (
  request: Request = fetch,
  partLength?: number
): TreesApi => {
  const ask = async (body: TreesRequest): Promise<unknown> => {
    let response: Response;
    try {
      response = await request("/api/trees", {
        body: await pack(body),
        // Not `Content-Encoding`: whatever stands between might unpack it.
        headers: { "Content-Type": "application/gzip" },
        method: "POST",
      });
    } catch (error) {
      throw new KnownProblemError("server-unreachable", { cause: error });
    }
    if (!response.ok) {
      const code = PROBLEMS[response.status];
      throw code
        ? new KnownProblemError(code)
        : new Error(`Trees ${body.op}: status ${response.status}.`);
    }
    return await response.json();
  };
  // Browser and server come from one build, so what it says has the shape
  // `protocol.ts` gives it.
  /* oxlint-disable typescript/no-unsafe-type-assertion */
  return {
    create: async (name) =>
      ((await ask({ name, op: "create" })) as { id: string }).id,
    fill: async (id, statements) => {
      await ask({ id, op: "fill", statements });
    },
    finish: async (id) => {
      await ask({ id, op: "finish" });
    },
    list: async () => (await ask({ op: "list" })) as TreeEntry[],
    read: async (id) => (await ask({ id, op: "read" })) as TreeState,
    remove: async (id) => {
      await ask({ id, op: "remove" });
    },
    rename: async (id, name) => {
      await ask({ id, name, op: "rename" });
    },
    revision: async (id) =>
      ((await ask({ id, op: "revision" })) as { revision: number }).revision,
    write: async (id, revision, statements) => {
      const parts = partsToSend(statements, partLength);
      const whole = parts.length === 1;
      const key = crypto.randomUUID();
      for (const [part, some] of whole ? [] : parts.entries()) {
        await ask({ id, key, op: "stage", part, statements: some });
      }
      const answer = await ask({
        id,
        op: "write",
        revision,
        ...(whole ? { statements } : { staged: key, statements: [] }),
      });
      return (answer as { revision: number }).revision;
    },
  };
  /* oxlint-enable typescript/no-unsafe-type-assertion */
};
