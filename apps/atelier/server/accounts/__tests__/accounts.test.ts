import { afterAll, describe, expect, test } from "bun:test";
import { mkdtempSync, rmSync } from "node:fs";
import { tmpdir } from "node:os";
import path from "node:path";

import { createClient } from "@libsql/client";
import {
  createDemoTree,
  KnownProblemError,
  migrate,
  openTreeStore,
} from "@urahn/core";
import type { DatabaseAdapter } from "@urahn/core";
import {
  createBunSqliteTestAdapter,
  createMemoryMediaStore,
} from "@urahn/core/testing";

import { fileHost } from "../../../scripts/accounts-in-dev.ts";
import { createTreesApi } from "../../../src/account/api.ts";
import type { TreesApi } from "../../../src/account/api.ts";
import { verifyAddress } from "../../../src/account/session.ts";
import { openSyncedDatabase } from "../../../src/account/synced-database.ts";
import { readCopy, statementsOf } from "../../../src/account/tree-copy.ts";
import type { SignInMail } from "../auth.ts";
import { createAccounts } from "../service.ts";

const BASE = "http://localhost:5174";
const ADA = "ada@example.com";
const BEN = "ben@example.com";

const folders: string[] = [];
afterAll(() => {
  for (const folder of folders) {
    rmSync(folder, { force: true, recursive: true });
  }
});

const tokenOf = (mail: SignInMail | undefined): string =>
  mail?.link.split("#sign-in=")[1] ?? "";

const serve = () => {
  const folder = mkdtempSync(path.join(tmpdir(), "atelier-"));
  folders.push(folder);
  const mails: SignInMail[] = [];
  const invited = new Set([ADA, BEN]);
  const accounts = createAccounts({
    baseUrl: BASE,
    client: createClient({ url: `file:${path.join(folder, "accounts.db")}` }),
    host: fileHost(folder),
    invited,
    secret: "a-secret-for-tests-only-0123456789-abcdefgh",
    sendMail: async (mail) => {
      mails.push(mail);
      await Promise.resolve();
    },
  });
  let caller = 0;
  /** A browser of its own: it keeps its cookies. */
  const browser = () => {
    const cookies = new Map<string, string>();
    caller += 1;
    const address = `10.0.0.${caller}`;
    const request = async (
      url: string,
      init: RequestInit = {}
    ): Promise<Response> => {
      const headers = new Headers(init.headers);
      headers.set(
        "cookie",
        [...cookies].map((pair) => pair.join("=")).join("; ")
      );
      headers.set("origin", BASE);
      headers.set("sec-fetch-site", "same-origin");
      headers.set("x-real-ip", address);
      const asked = new Request(new URL(url, BASE), { ...init, headers });
      const response = url.startsWith("/api/trees")
        ? await accounts.trees(asked)
        : await accounts.auth(asked);
      for (const cookie of response.headers.getSetCookie()) {
        const [pair = ""] = cookie.split(";");
        const cut = pair.indexOf("=");
        cookies.set(pair.slice(0, cut), pair.slice(cut + 1));
      }
      if (response.headers.get("content-encoding") !== "gzip") {
        return response;
      }
      // What a browser does by itself.
      const bytes = Bun.gunzipSync(
        new Uint8Array(await response.arrayBuffer())
      );
      return new Response(bytes, { status: response.status });
    };
    return {
      api: createTreesApi(request),
      /** Sends every change in parts of a few letters. */
      apiInParts: createTreesApi(request, 100),
      request,
    };
  };
  const askForLink = async (
    { request }: ReturnType<typeof browser>,
    email: string
  ): Promise<Response> =>
    await request("/api/auth/sign-in/magic-link", {
      body: JSON.stringify({ email, metadata: { language: "de" } }),
      headers: { "content-type": "application/json" },
      method: "POST",
    });
  const signIn = async (email: string) => {
    const own = browser();
    await askForLink(own, email);
    const verified = await own.request(verifyAddress(tokenOf(mails.at(-1))));
    return { ...own, verified };
  };
  return { accounts, askForLink, browser, invited, mails, signIn };
};

const openEmpty = async (): Promise<DatabaseAdapter> =>
  await Promise.resolve(createBunSqliteTestAdapter());

const demo = async (): Promise<DatabaseAdapter> => {
  const db = createBunSqliteTestAdapter();
  await createDemoTree(await openTreeStore(db, { name: "Demo" }), {
    derivatives: { thumbnail: async () => await Promise.resolve(null) },
    files: createMemoryMediaStore(),
    locale: "de",
  });
  return db;
};

const send = async (api: TreesApi, db: DatabaseAdapter): Promise<string> => {
  const id = await api.create("Demo");
  await api.fill(id, statementsOf(await readCopy(db.query)));
  await api.finish(id);
  return id;
};

const emptyTree = async (api: TreesApi): Promise<string> => {
  const db = await openEmpty();
  await migrate(db);
  return await send(api, db);
};

const codeOf = async (work: Promise<unknown>): Promise<string> => {
  try {
    await work;
    return "nothing";
  } catch (error) {
    return error instanceof KnownProblemError ? error.code : String(error);
  }
};

const nameOf = async (db: DatabaseAdapter): Promise<unknown> => {
  const { rows } = await db.query({
    sql: "SELECT value FROM tree_meta WHERE key = 'name'",
  });
  return rows[0]?.[0];
};

const setName = (name: string) => [
  {
    params: [name, 1, name],
    sql: "INSERT INTO tree_meta (key, value, updated_at) VALUES ('name', ?, ?) ON CONFLICT (key) DO UPDATE SET value = ?",
  },
];

describe("signing in", () => {
  test("the link of the mail signs in, and only once", async () => {
    const { browser, signIn, mails } = serve();
    const { request, verified } = await signIn(ADA);
    expect(verified.status).toBe(302);
    expect(verified.headers.get("location")).toBe(`${BASE}/`);
    const answer = await request("/api/auth/get-session");
    const session: unknown = await answer.json();
    expect(session).toMatchObject({ user: { email: ADA } });

    const second = await browser().request(
      verifyAddress(tokenOf(mails.at(-1)))
    );
    expect(second.headers.get("location")).toContain("sign-in=expired");
    expect(second.headers.getSetCookie()).toEqual([]);
  });

  test("who is not invited gets the same answer and no mail", async () => {
    const { askForLink, browser, mails } = serve();
    const known = await askForLink(browser(), ADA);
    const unknown = await askForLink(browser(), "eve@example.com");
    expect(unknown.status).toBe(known.status);
    expect(await unknown.text()).toBe(await known.text());
    expect(mails.map(({ email }) => email)).toEqual([ADA]);
  });

  test("whoever is no longer invited is out at once", async () => {
    const { invited, signIn } = serve();
    const { api } = await signIn(ADA);
    expect(await api.list()).toEqual([]);
    invited.delete(ADA);
    expect(await codeOf(api.list())).toBe("signed-out");
  });

  test("asking for many links is slowed down", async () => {
    const { askForLink, browser } = serve();
    const own = browser();
    const statuses: number[] = [];
    for (let count = 0; count < 7; count += 1) {
      // oxlint-disable-next-line no-await-in-loop -- one after the other
      const { status } = await askForLink(own, ADA);
      statuses.push(status);
    }
    expect(statuses.at(-1)).toBe(429);
  });

  test("signing out ends the session", async () => {
    const { signIn } = serve();
    const { api, request } = await signIn(ADA);
    await request("/api/auth/sign-out", {
      body: "{}",
      headers: { "content-type": "application/json" },
      method: "POST",
    });
    expect(await codeOf(api.list())).toBe("signed-out");
  });
});

describe("the trees of an account", () => {
  test("nothing without a session, nor from another site", async () => {
    const { accounts, browser } = serve();
    expect(await codeOf(browser().api.list())).toBe("signed-out");
    const foreign = await accounts.trees(
      new Request(`${BASE}/api/trees`, {
        body: "x",
        headers: { "sec-fetch-site": "cross-site" },
        method: "POST",
      })
    );
    expect(foreign.status).toBe(403);
  });

  test("a whole tree comes back as it was sent", async () => {
    const { signIn } = serve();
    const { api } = await signIn(ADA);
    const original = await demo();
    const id = await send(api, original);
    const listed = await api.list();
    expect(listed.map((tree) => tree.id)).toEqual([id]);

    const { db } = await openSyncedDatabase({
      api,
      id,
      onReplaced: () => {
        // Nobody else changes it here.
      },
      openEmpty,
    });
    expect(await readCopy(db.query)).toEqual(await readCopy(original.query));
    const store = await openTreeStore(db, { name: "Demo" });
    expect(await store.search("Lindner")).not.toEqual([]);
    const broken = await db.query({ sql: "PRAGMA foreign_key_check" });
    expect(broken.rows).toEqual([]);
  });

  test("nobody reaches the tree of somebody else", async () => {
    const { signIn } = serve();
    const ada = await signIn(ADA);
    const ben = await signIn(BEN);
    const id = await emptyTree(ada.api);
    expect(await ben.api.list()).toEqual([]);
    expect(await codeOf(ben.api.read(id))).toBe("project-not-here");
    expect(await codeOf(ben.api.revision(id))).toBe("project-not-here");
    expect(await codeOf(ben.api.write(id, 1, setName("Ben")))).toBe(
      "project-not-here"
    );
    expect(await codeOf(ben.api.remove(id))).toBe("project-not-here");
    await ben.api.rename(id, "Ben");
    const [tree] = await ada.api.list();
    expect(tree?.name).toBe("Demo");
  });

  test("a tree that is still being sent is not listed", async () => {
    const { signIn } = serve();
    const { api } = await signIn(ADA);
    const id = await api.create("Half");
    expect(await api.list()).toEqual([]);
    expect(await codeOf(api.read(id))).toBe("project-not-here");
  });

  test("a deleted tree is gone", async () => {
    const { signIn } = serve();
    const { api } = await signIn(ADA);
    const id = await emptyTree(api);
    await api.remove(id);
    expect(await api.list()).toEqual([]);
    expect(await codeOf(api.read(id))).toBe("project-not-here");
  });

  test("statements that leave the tree are refused", async () => {
    const { signIn } = serve();
    const { api } = await signIn(ADA);
    const id = await emptyTree(api);
    for (const sql of [
      "ATTACH DATABASE 'other.db' AS other",
      "PRAGMA foreign_keys = OFF",
      "/* */ ATTACH DATABASE 'other.db' AS other",
    ]) {
      // oxlint-disable-next-line no-await-in-loop -- one after the other
      expect(await codeOf(api.write(id, 1, [{ sql }]))).toContain("400");
    }
    expect(await api.revision(id)).toBe(1);
  });
});

const twoDevices = async () => {
  const { signIn } = serve();
  const phone = await signIn(ADA);
  const laptop = await signIn(ADA);
  const id = await emptyTree(phone.api);
  const replaced: string[] = [];
  const open = async (api: TreesApi, device: string) =>
    await openSyncedDatabase({
      api,
      id,
      onReplaced: () => {
        replaced.push(device);
      },
      openEmpty,
    });
  return {
    laptop: await open(laptop.api, "laptop"),
    phone: await open(phone.api, "phone"),
    replaced,
  };
};

describe("two devices", () => {
  test("coming back to a device brings what the other one stored", async () => {
    const { laptop, phone } = await twoDevices();
    await phone.db.batch(setName("Lindner"));
    expect(await laptop.catchUp()).toBe(true);
    expect(await nameOf(laptop.db)).toBe("Lindner");
    expect(await laptop.catchUp()).toBe(false);
  });

  test("a change on an old state is refused, then goes on top", async () => {
    const { laptop, phone, replaced } = await twoDevices();
    await phone.db.batch(setName("Phone"));
    expect(await codeOf(laptop.db.batch(setName("Laptop")))).toBe(
      "changed-elsewhere"
    );
    expect(replaced).toEqual(["laptop"]);
    expect(await nameOf(laptop.db)).toBe("Phone");
    await laptop.db.batch(setName("Laptop"));
    await phone.catchUp();
    expect(await nameOf(phone.db)).toBe("Laptop");
  });

  test("a change in many parts is stored as one, or not at all", async () => {
    const { signIn } = serve();
    const { api, apiInParts } = await signIn(ADA);
    const id = await emptyTree(api);
    const open = async () =>
      await openSyncedDatabase({
        api: apiInParts,
        id,
        onReplaced: () => {
          // Asked for by the refusal below.
        },
        openEmpty,
      });
    const phone = await open();
    const laptop = await open();
    const change = [...setName("One"), ...setName("Two"), ...setName("Three")];
    await phone.db.batch(change);
    expect(await nameOf(phone.db)).toBe("Three");
    expect(await codeOf(laptop.db.batch(change))).toBe("changed-elsewhere");
    expect(await api.revision(id)).toBe(2);
    const { copy } = await api.read(id);
    expect(copy.rows.map(({ table }) => table)).not.toContain("atelier_stage");
  });

  test("a change that fails leaves server and copy as they were", async () => {
    const { phone, laptop } = await twoDevices();
    const failing = phone.db.batch([
      ...setName("Half"),
      { sql: "INSERT INTO no_such_table VALUES (1)" },
    ]);
    expect(await codeOf(failing)).toContain("500");
    expect(await nameOf(phone.db)).not.toBe("Half");
    expect(await laptop.catchUp()).toBe(false);
  });
});
