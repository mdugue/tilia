import { expect, test } from "bun:test";

import type { ResponseEnvelope, WorkerRequest } from "../protocol";
import { createRpcClient } from "../rpc";
import type { WorkerPort } from "../rpc";
import { createTabLink } from "../tab-link";
import type { ChannelPort, LinkMessage, LockPort } from "../tab-link";
import { errorOf } from "./helpers";

type Listener = (event: { data?: unknown; message?: string }) => void;

/** One browser: its channel, its lock and the tabs in it. */
const createBrowser = () => {
  const ears = new Map<string, (data: unknown) => void>();
  let holder: { tab: string; release: () => void } | null = null;
  const line: { tab: string; grant: () => void }[] = [];

  const grantNext = (): void => {
    holder = null;
    line.shift()?.grant();
  };

  const channelOf = (tab: string): ChannelPort => ({
    listen: (listener) => {
      ears.set(tab, listener);
    },
    send: (message: LinkMessage) => {
      const copy: unknown = structuredClone(message);
      for (const [other, hear] of ears) {
        if (other !== tab) {
          queueMicrotask(() => {
            hear(copy);
          });
        }
      }
    },
  });

  const locksOf = (tab: string): LockPort => ({
    acquire: async (wait, hold) => {
      if (holder && !wait) {
        await hold(false);
        return;
      }
      if (holder) {
        const turn = Promise.withResolvers<null>();
        line.push({
          grant: () => {
            turn.resolve(null);
          },
          tab,
        });
        await turn.promise;
      }
      const released = Promise.withResolvers<null>();
      holder = {
        release: () => {
          released.resolve(null);
        },
        tab,
      };
      void (async () => {
        await hold(true);
        released.resolve(null);
      })();
      await released.promise;
      grantNext();
    },
    wanted: async () => await Promise.resolve(line.length > 0),
  });

  /** A tab that closes: it hears nothing more, and its lock goes on. */
  const close = (tab: string): void => {
    ears.delete(tab);
    if (holder?.tab === tab) {
      holder.release();
    }
  };

  return { channelOf, close, locksOf };
};

/**
 * A worker that answers with the name of its tab. `noPool` makes it fail to
 * take the pool over as long as it says so.
 */
const createWorker = (tab: string, noPool: () => boolean = () => false) => {
  const listeners: Listener[] = [];
  const errorListeners: Listener[] = [];
  const asked: WorkerRequest[] = [];
  const open = new Set<number>();
  const copies = new Set<number>();
  let alive = true;
  const result = (request: WorkerRequest): unknown => {
    switch (request.type) {
      case "init": {
        if (noPool()) {
          throw new Error("The database pool could not be taken over.");
        }
        return { persistence: "opfs", reason: "" };
      }
      case "open": {
        open.add(request.db);
        return null;
      }
      case "openCopy": {
        copies.add(request.db);
        return null;
      }
      case "query": {
        if (!(open.has(request.db) || copies.has(request.db))) {
          throw new Error(`Database connection ${request.db} is not open.`);
        }
        return { columns: ["tab"], rows: [[tab]] };
      }
      case "release": {
        open.clear();
        return true;
      }
      case "batch":
      case "close":
      case "deleteFile":
      case "export":
      case "import":
      case "readFile":
      case "writeFile": {
        return null;
      }
      default: {
        return null;
      }
    }
  };
  const port: WorkerPort = {
    addEventListener: (type, listener) => {
      (type === "message" ? listeners : errorListeners).push(listener);
    },
    postMessage: ({ id, request }) => {
      asked.push(request);
      queueMicrotask(() => {
        if (!alive) {
          return;
        }
        let response: ResponseEnvelope;
        try {
          response = { id, ok: true, result: result(request) };
        } catch (error) {
          response = { error: String(error), id, ok: false };
        }
        for (const listener of listeners) {
          listener({ data: response });
        }
      });
    },
  };
  return {
    asked,
    /** The worker's file does not load: it never answers anything. */
    crash: () => {
      alive = false;
      for (const listener of errorListeners) {
        listener({ message: "Failed to load the worker." });
      }
    },
    die: () => {
      alive = false;
    },
    port,
  };
};

const openTab = (
  browser: ReturnType<typeof createBrowser>,
  tab: string,
  {
    locks = browser.locksOf(tab),
    noPool,
    shown = () => true,
  }: {
    locks?: LockPort;
    noPool?: () => boolean;
    shown?: () => boolean;
  } = {}
) => {
  const worker = createWorker(tab, noPool);
  const link = createTabLink({
    channel: browser.channelOf(tab),
    locks,
    shown,
    tab,
    worker: worker.port,
  });
  return { link, rpc: createRpcClient(link.port), worker };
};

const settle = async (): Promise<void> => {
  for (let round = 0; round < 20; round += 1) {
    await Promise.resolve();
  }
};

const QUERY = { statement: { sql: "SELECT 1" }, type: "query" } as const;

const openTree = async (
  rpc: ReturnType<typeof createRpcClient>,
  db: number
): Promise<void> => {
  await rpc.call({ db, file: "/projects/a/tree.sqlite", type: "open" });
};

const tabOf = async (
  rpc: ReturnType<typeof createRpcClient>,
  db: number
): Promise<unknown> => {
  const { rows } = await rpc.call({ ...QUERY, db });
  return rows[0]?.[0];
};

test("a second tab works on the database of the tab that leads", async () => {
  const browser = createBrowser();
  const first = openTab(browser, "first");
  await settle();
  const second = openTab(browser, "second");

  expect(await second.rpc.call({ type: "init" })).toEqual({
    persistence: "opfs",
    reason: "",
  });
  await openTree(second.rpc, 7);
  expect(await tabOf(second.rpc, 7)).toBe("first");
  expect(second.worker.asked).toEqual([]);
  expect(first.worker.asked.map((request) => request.type)).toContain("open");
});

test("media files are read in the tab's own worker", async () => {
  const browser = createBrowser();
  const first = openTab(browser, "first");
  await settle();
  const second = openTab(browser, "second");

  await second.rpc.call({ path: ["projects", "a", "x.jpg"], type: "readFile" });
  expect(second.worker.asked.map((request) => request.type)).toEqual([
    "readFile",
  ]);
  expect(first.worker.asked.map((request) => request.type)).not.toContain(
    "readFile"
  );
});

const openCopy = async (
  rpc: ReturnType<typeof createRpcClient>,
  db: number
): Promise<void> => {
  await rpc.call({ bytes: new Uint8Array([1]), db, type: "openCopy" });
};

test("a copy of a database outlives the tab that leads", async () => {
  const browser = createBrowser();
  const first = openTab(browser, "first");
  await settle();
  const second = openTab(browser, "second");
  await openCopy(second.rpc, 5);

  first.worker.die();
  browser.close("first");
  expect(await tabOf(second.rpc, 5)).toBe("second");
  // What was done to the copy is not lost or done halfway either.
  await second.rpc.call({ db: 5, statements: [], type: "batch" });
});

test("a copy stays open while its tab hands the pool on", async () => {
  const browser = createBrowser();
  const first = openTab(browser, "first", { shown: () => false });
  await openCopy(first.rpc, 5);
  const second = openTab(browser, "second");
  await openTree(second.rpc, 7);

  expect(await tabOf(second.rpc, 7)).toBe("second");
  expect(await tabOf(first.rpc, 5)).toBe("first");
});

test("a tab whose worker did not load has the leader open its copies", async () => {
  const browser = createBrowser();
  openTab(browser, "first");
  await settle();
  const second = openTab(browser, "second");
  await settle();
  second.worker.crash();
  await openCopy(second.rpc, 5);
  expect(await tabOf(second.rpc, 5)).toBe("first");
});

test("when the leading tab closes, the next one takes the pool over", async () => {
  const browser = createBrowser();
  const first = openTab(browser, "first");
  await settle();
  const second = openTab(browser, "second");
  await openTree(second.rpc, 7);

  first.worker.die();
  const query = tabOf(second.rpc, 7);
  const batch = second.rpc.call({ db: 7, statements: [], type: "batch" });
  await settle();
  browser.close("first");

  // The connection is opened again in the new leader before the query.
  expect(await query).toBe("second");
  expect(second.worker.asked[0]).toEqual({ takeover: true, type: "init" });
  // A change that may or may not have been stored is not sent twice.
  const error = await errorOf(batch);
  expect(error).toMatchObject({ code: "tab-closed" });
});

test("a stored change is announced to the other tabs only", async () => {
  const browser = createBrowser();
  const first = openTab(browser, "first");
  const second = openTab(browser, "second");
  const heard: string[] = [];
  first.link.onChange("a", () => {
    heard.push("first");
  });
  const stop = second.link.onChange("a", () => {
    heard.push("second");
  });
  second.link.onChange("b", () => {
    heard.push("other project");
  });

  first.link.announce("a");
  await settle();
  stop();
  first.link.announce("a");
  await settle();

  expect(heard).toEqual(["second"]);
});

/** What the tab hears about the others on `project`, the last count first. */
const countOn = (link: ReturnType<typeof openTab>["link"], project: string) => {
  const counts: number[] = [];
  const leave = link.visit(project, (others) => {
    counts.unshift(others);
  });
  return { counts, leave };
};

test("each tab knows how many others have its project open", async () => {
  const browser = createBrowser();
  const first = openTab(browser, "first");
  const second = openTab(browser, "second");
  const third = openTab(browser, "third");

  const one = countOn(first.link, "a");
  await settle();
  expect(one.counts[0]).toBe(0);

  const two = countOn(second.link, "a");
  const elsewhere = countOn(third.link, "b");
  await settle();
  expect(one.counts[0]).toBe(1);
  expect(two.counts[0]).toBe(1);
  expect(elsewhere.counts[0]).toBe(0);

  two.leave();
  await settle();
  expect(one.counts[0]).toBe(0);
});

test("a leading tab that closed without a word is no longer counted", async () => {
  const browser = createBrowser();
  const first = openTab(browser, "first");
  await settle();
  const second = openTab(browser, "second");
  countOn(first.link, "a");
  const two = countOn(second.link, "a");
  await settle();
  expect(two.counts[0]).toBe(1);

  browser.close("first");
  // The next leader lets a late word from the last one arrive first.
  await Bun.sleep(150);
  await settle();
  expect(two.counts[0]).toBe(0);
});

test("a hidden leading tab hands the pool to a tab on screen", async () => {
  const browser = createBrowser();
  const first = openTab(browser, "first", { shown: () => false });
  await settle();
  const second = openTab(browser, "second");
  await openTree(second.rpc, 7);

  expect(await tabOf(second.rpc, 7)).toBe("second");
  expect(first.worker.asked.map((request) => request.type)).toContain(
    "release"
  );
});

test("a tab still busy starting gets the pool of a hidden one too", async () => {
  const browser = createBrowser();
  openTab(browser, "first", { shown: () => false });
  await settle();
  const locks = browser.locksOf("second");
  const second = openTab(browser, "second", {
    // The answer that the lock is taken waits for the page to be free: the
    // leader has long heard of this tab when it gets in line.
    locks: {
      ...locks,
      acquire: async (wait, hold) => {
        await locks.acquire(wait, async (granted) => {
          await Bun.sleep(20);
          await hold(granted);
        });
      },
    },
  });
  await openTree(second.rpc, 7);
  await Bun.sleep(300);

  expect(await tabOf(second.rpc, 7)).toBe("second");
});

test("a hidden tab keeps leading while no other tab is on screen", async () => {
  const browser = createBrowser();
  openTab(browser, "first", { shown: () => false });
  await settle();
  const second = openTab(browser, "second", { shown: () => false });
  await openTree(second.rpc, 7);

  expect(await tabOf(second.rpc, 7)).toBe("first");
});

test("a tab that cannot take the pool over leaves it to the next in line", async () => {
  const browser = createBrowser();
  const first = openTab(browser, "first");
  await settle();
  const second = openTab(browser, "second", { noPool: () => true });
  await settle();
  const third = openTab(browser, "third");
  await openTree(third.rpc, 9);

  first.worker.die();
  browser.close("first");
  await Bun.sleep(150);
  // The databases are on disk, only not at hand: a tab that opened them by
  // itself now could end up with an empty one in memory.
  expect(third.worker.asked).toEqual([]);

  expect(await tabOf(third.rpc, 9)).toBe("third");
  expect(third.worker.asked[0]).toEqual({ takeover: true, type: "init" });
  // The tab that failed works on the third one's databases now.
  await openTree(second.rpc, 7);
  expect(await tabOf(second.rpc, 7)).toBe("third");
});

test("the only tab left tries again until it has the pool", async () => {
  const browser = createBrowser();
  const first = openTab(browser, "first");
  await settle();
  let blocked = true;
  const second = openTab(browser, "second", { noPool: () => blocked });
  await openTree(second.rpc, 7);

  first.worker.die();
  browser.close("first");
  await Bun.sleep(150);
  const query = tabOf(second.rpc, 7);
  blocked = false;
  expect(await query).toBe("second");
});

test("a tab whose worker does not start leaves the pool to the next", async () => {
  const browser = createBrowser();
  const first = openTab(browser, "first");
  first.worker.crash();
  await settle();
  const second = openTab(browser, "second");
  await openTree(second.rpc, 7);
  expect(await tabOf(second.rpc, 7)).toBe("second");
});

test("a tab whose worker did not load never keeps the pool from the others", async () => {
  const browser = createBrowser();
  const first = openTab(browser, "first");
  await settle();
  const second = openTab(browser, "second");
  await settle();
  second.worker.crash();
  const third = openTab(browser, "third");
  await openTree(third.rpc, 7);

  first.worker.die();
  browser.close("first");
  expect(await tabOf(third.rpc, 7)).toBe("third");
  await openTree(second.rpc, 9);
  expect(await tabOf(second.rpc, 9)).toBe("third");
});

test("changes keep their order when the leading tab goes", async () => {
  const browser = createBrowser();
  const first = openTab(browser, "first", { shown: () => false });
  await settle();
  const second = openTab(browser, "second", { shown: () => false });
  await openTree(second.rpc, 7);

  first.worker.die();
  const query = tabOf(second.rpc, 7);
  await settle();
  browser.close("first");
  await settle();
  const batch = second.rpc.call({ db: 7, statements: [], type: "batch" });
  await query;
  await batch;
  expect(second.worker.asked.map((request) => request.type)).toEqual([
    "init",
    "open",
    "query",
    "batch",
  ]);
});
