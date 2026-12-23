import { mkdirSync, rmSync } from "node:fs";
import type { IncomingMessage, ServerResponse } from "node:http";
import path from "node:path";
import { buffer } from "node:stream/consumers";

import { createClient } from "@libsql/client";
import type { Plugin } from "vite";

import { serverDatabase } from "../server/accounts/database.ts";
import { createAccounts } from "../server/accounts/service.ts";
import type { TreeHost } from "../server/accounts/tree-host.ts";

const DATA = path.join(import.meta.dirname, "..", ".data");
const DEV_ADDRESS = "http://localhost:5174";
export const DEV_EMAIL = "du@example.com";

/** One file for each tree, in place of a database at Turso. */
export const fileHost = (folder: string): TreeHost => {
  const fileOf = (id: string): string => path.join(folder, `tree-${id}.sqlite`);
  return {
    create: async (id) => await Promise.resolve(`file:${fileOf(id)}`),
    open: (url) => serverDatabase(createClient({ url })),
    remove: async (id) => {
      await Promise.resolve();
      for (const ending of ["", "-shm", "-wal"]) {
        rmSync(`${fileOf(id)}${ending}`, { force: true });
      }
    },
  };
};

const toRequest = async (incoming: IncomingMessage): Promise<Request> => {
  const headers = new Headers();
  for (const [name, value] of Object.entries(incoming.headers)) {
    headers.set(name, Array.isArray(value) ? value.join(", ") : (value ?? ""));
  }
  headers.set("x-real-ip", "127.0.0.1");
  const { method = "GET", originalUrl = "/" } = {
    method: incoming.method,
    originalUrl:
      "originalUrl" in incoming ? String(incoming.originalUrl) : incoming.url,
  };
  return new Request(new URL(originalUrl, DEV_ADDRESS), {
    body: method === "GET" ? undefined : new Uint8Array(await buffer(incoming)),
    headers,
    method,
  });
};

const send = async (
  response: Response,
  outgoing: ServerResponse
): Promise<void> => {
  outgoing.statusCode = response.status;
  outgoing.setHeaders(response.headers);
  outgoing.end(new Uint8Array(await response.arrayBuffer()));
};

const serve =
  (answer: (request: Request) => Promise<Response>) =>
  async (
    incoming: IncomingMessage,
    outgoing: ServerResponse,
    fail: (error: unknown) => void
  ): Promise<void> => {
    try {
      await send(await answer(await toRequest(incoming)), outgoing);
    } catch (error) {
      fail(error);
    }
  };

/**
 * Accounts in `vite dev`: databases are files in `apps/atelier/.data`, and
 * the link stands in the terminal instead of a mail.
 */
export const accountsInDev = (): Plugin => ({
  apply: "serve",
  configureServer: ({ config, middlewares }) => {
    mkdirSync(DATA, { recursive: true });
    const accounts = createAccounts({
      baseUrl: DEV_ADDRESS,
      client: createClient({
        url: `file:${path.join(DATA, "accounts.sqlite")}`,
      }),
      host: fileHost(DATA),
      invited: new Set([DEV_EMAIL]),
      secret: "only-for-development-on-this-computer-0123456789",
      sendMail: async ({ link }) => {
        config.logger.info(`Sign in: ${link}`);
        await Promise.resolve();
      },
    });
    middlewares.use("/api/auth", (...call) => {
      void serve(accounts.auth)(...call);
    });
    middlewares.use("/api/trees", (...call) => {
      void serve(accounts.trees)(...call);
    });
  },
  name: "urahn-atelier-accounts",
});
