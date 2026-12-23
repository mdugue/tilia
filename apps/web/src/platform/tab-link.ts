// Several tabs, one database (ADR 004). The pool of `opfs-sahpool` holds
// its files open, so it can belong to one tab only. Every tab runs its
// own SQLite worker; the tab that holds the Web Lock `POOL_LOCK_NAME` leads
// and keeps the pool in its worker, and the other tabs send their requests
// for it over a BroadcastChannel. When the leading tab closes, the next one
// in line takes over; when it is hidden while another tab waits, it hands
// the pool on (a phone stops hidden tabs). The databases of project folders
// live in the leading tab's worker too, so that there is one copy of each.
//
// Which tab leads is decided by the state machine in `tab-machine.ts`; this
// file carries out what it decides and passes the requests on.
import { createActor } from "xstate";

import type {
  RequestEnvelope,
  ResponseEnvelope,
  WorkerRequest,
} from "./protocol";
import { isResponseEnvelope, POOL_LOCK_NAME } from "./protocol";
import type { WorkerPort } from "./rpc";
import { createTabMachine } from "./tab-machine";

/** How the tabs reach each other: a `BroadcastChannel`; tests pass a fake. */
export interface ChannelPort {
  send: (message: LinkMessage) => void;
  listen: (listener: (data: unknown) => void) => void;
}

/** The slice of Web Locks the link needs; tests pass a fake. */
export interface LockPort {
  /**
   * Calls `hold` once the pool lock is this tab's and keeps it until `hold`
   * settles. Without `wait`, calls `hold(false)` at once when it is taken.
   */
  acquire: (
    wait: boolean,
    hold: (granted: boolean) => Promise<void>
  ) => Promise<void>;
  /** Whether another tab waits for the lock. */
  wanted: () => Promise<boolean>;
}

export type LinkMessage =
  | { kind: "ask"; from: string; id: number; request: WorkerRequest }
  | { kind: "answer"; to: string; response: ResponseEnvelope }
  | { kind: "who" }
  /** `shared`: the databases are on disk, so other tabs may use them. */
  | { kind: "lead"; tab: string; shared: boolean }
  | { kind: "resign"; tab: string }
  /** The last leader is gone and `tab`, next in line, has no pool yet. */
  | { kind: "vacant"; tab: string }
  | { kind: "changed"; project: string }
  | { kind: "here"; project: string; tab: string; reply?: boolean }
  | { kind: "gone"; project: string; tab: string }
  | { kind: "seen"; tab: string; shown: boolean };

export interface TabLink {
  /** What the RPC client talks to, in place of the worker. */
  port: WorkerPort;
  /** Tells the other tabs that a change to `project` was stored. */
  announce: (project: string) => void;
  /** Calls `listener` when another tab stored a change to `project`. */
  onChange: (project: string, listener: () => void) => () => void;
  /**
   * Says that this tab has `project` open until the returned function is
   * called, and calls `listener` with the number of other tabs that have
   * it open, now and whenever it changes.
   */
  visit: (project: string, listener: (others: number) => void) => () => void;
}

interface LinkOptions {
  worker: WorkerPort;
  channel: ChannelPort;
  /** `null` where the browser has no Web Locks: this tab simply leads. */
  locks: LockPort | null;
  /** The tab's own name on the channel. */
  tab?: string;
  /** Whether the tab is on screen; tests pass their own. */
  shown?: () => boolean;
}

type Listener = (event: { data?: unknown; message?: string }) => void;

const LINK_KINDS = new Set([
  "ask",
  "answer",
  "who",
  "lead",
  "resign",
  "vacant",
  "changed",
  "here",
  "gone",
  "seen",
]);

const isLinkMessage = (value: unknown): value is LinkMessage =>
  typeof value === "object" &&
  value !== null &&
  "kind" in value &&
  LINK_KINDS.has(String(value.kind));

const isOnDisk = (result: unknown): boolean =>
  typeof result === "object" &&
  result !== null &&
  "persistence" in result &&
  result.persistence === "opfs";

/**
 * Where a request runs: in the worker of the tab that leads, which holds
 * the databases, or in the tab's own (media files kept in the browser).
 */
const RUNS_IN: Record<WorkerRequest["type"], "leader" | "here"> = {
  batch: "leader",
  close: "leader",
  deleteFile: "leader",
  export: "leader",
  flush: "leader",
  import: "leader",
  init: "leader",
  open: "leader",
  openCopy: "leader",
  openFolder: "leader",
  query: "leader",
  readFile: "here",
  release: "leader",
  writeFile: "here",
};

const staysHere = (request: WorkerRequest): boolean =>
  RUNS_IN[request.type] === "here";

/**
 * A batch sent to a tab that then closed may or may not have been stored;
 * sending it again could store it twice, so it fails instead.
 */
const lostAnswer = (
  id: number,
  code: "tab-closed" | "tab-unresponsive" = "tab-closed"
): ResponseEnvelope => ({
  code,
  error:
    code === "tab-closed"
      ? "The tab that held the database closed while a change was stored."
      : "No tab answers for the database.",
  id,
  name: "KnownProblemError",
  ok: false,
});

/** How long a request waits for a tab to lead before it gives up. */
const NO_LEADER_MS = 10_000;
export const createTabLink = ({
  worker,
  channel,
  locks,
  tab = crypto.randomUUID(),
  shown = () =>
    typeof document === "undefined" || document.visibilityState === "visible",
}: LinkOptions): TabLink => {
  const listeners: Record<"message" | "error", Listener[]> = {
    error: [],
    message: [],
  };
  const emit = (response: ResponseEnvelope): void => {
    for (const listener of listeners.message) {
      listener({ data: response });
    }
  };

  /** How this tab opened its connections, to open them again elsewhere. */
  const opened = new Map<number, WorkerRequest>();
  /** Sent to the leading tab and not answered yet. */
  const sent = new Map<number, RequestEnvelope>();
  /** Waiting for a tab to lead. */
  const held: RequestEnvelope[] = [];
  /** What other tabs asked while this one was handing the pool on. */
  const askedMeanwhile: { envelope: RequestEnvelope; from: string }[] = [];
  /** Requests of the link itself (ids below 0): what to do with the answer. */
  const own = new Map<number, (response: ResponseEnvelope) => void>();
  let nextOwnId = -1;

  /** Keeps track of the connections, so a new leader can open them again. */
  const settle = (request: WorkerRequest, response: ResponseEnvelope): void => {
    if (
      (request.type === "open" || request.type === "openFolder") &&
      response.ok
    ) {
      opened.set(request.db, request);
    } else if (request.type === "close") {
      opened.delete(request.db);
    }
  };

  const answer = (request: WorkerRequest, response: ResponseEnvelope): void => {
    settle(request, response);
    const done = own.get(response.id);
    if (done) {
      own.delete(response.id);
      done(response);
      return;
    }
    emit(response);
  };

  // The worker sees ids of its own: requests come from this tab and others.
  const routes = new Map<
    number,
    { to: string | null; id: number; request: WorkerRequest }
  >();
  let nextWorkerId = 1;
  const toWorker = (
    { id, request }: RequestEnvelope,
    to: string | null,
    transfer: Transferable[] = []
  ): void => {
    const workerId = nextWorkerId;
    nextWorkerId += 1;
    routes.set(workerId, { id, request, to });
    worker.postMessage({ id: workerId, request }, transfer);
  };

  worker.addEventListener("message", ({ data }) => {
    if (!isResponseEnvelope(data)) {
      return;
    }
    const route = routes.get(data.id);
    if (!route) {
      return;
    }
    routes.delete(data.id);
    const response = { ...data, id: route.id };
    if (route.to === null) {
      answer(route.request, response);
    } else {
      channel.send({ kind: "answer", response, to: route.to });
    }
  });
  worker.addEventListener("error", (event) => {
    for (const [workerId, route] of routes) {
      const response: ResponseEnvelope = {
        error: `Database worker failed: ${event.message ?? "unknown error"}`,
        id: route.id,
        name: "DatabaseWorkerError",
        ok: false,
      };
      if (route.to !== null) {
        routes.delete(workerId);
        channel.send({ kind: "answer", response, to: route.to });
      } else if (own.has(route.id)) {
        routes.delete(workerId);
        answer(route.request, response);
      }
    }
    for (const listener of listeners.error) {
      listener(event);
    }
  });

  const ownRequest = (
    request: WorkerRequest,
    done: (response: ResponseEnvelope) => void = () => null
  ): RequestEnvelope => {
    const id = nextOwnId;
    nextOwnId -= 1;
    own.set(id, done);
    return { id, request };
  };

  /** The projects this tab has open, with who hears how many others do. */
  const visits = new Map<string, Set<(others: number) => void>>();
  /** The other tabs that have a project open, by project. */
  const visitors = new Map<string, Set<string>>();
  const tell = (project: string): void => {
    const others = visitors.get(project)?.size ?? 0;
    for (const listener of visits.get(project) ?? []) {
      listener(others);
    }
  };
  const arrive = (project: string, other: string): void => {
    const set = visitors.get(project) ?? new Set();
    if (!set.has(other)) {
      set.add(other);
      visitors.set(project, set);
      tell(project);
    }
  };
  const depart = (project: string, other: string): void => {
    if (visitors.get(project)?.delete(other)) {
      tell(project);
    }
  };
  const sayShown = (): void => {
    channel.send({ kind: "seen", shown: shown(), tab });
  };

  /** Tells the others which projects this tab has open, or that it left. */
  const sayOfAll = (kind: "here" | "gone"): void => {
    for (const project of visits.keys()) {
      channel.send({ kind, project, tab });
    }
  };

  const hearVisit = (
    data: Extract<LinkMessage, { kind: "here" | "gone" }>
  ): void => {
    if (data.kind === "gone") {
      depart(data.project, data.tab);
      return;
    }
    arrive(data.project, data.tab);
    // Whoever just came learns about this tab in return.
    if (!data.reply && visits.has(data.project)) {
      channel.send({ kind: "here", project: data.project, reply: true, tab });
    }
  };

  /** A request whose answer nobody waits for (the page is leaving). */
  const tellLeader = (request: WorkerRequest): void => {
    const id = nextOwnId;
    nextOwnId -= 1;
    channel.send({ from: tab, id, kind: "ask", request });
  };

  const ask = (envelope: RequestEnvelope): void => {
    sent.set(envelope.id, envelope);
    channel.send({ from: tab, kind: "ask", ...envelope });
  };

  let patience: ReturnType<typeof setTimeout> | null = null;
  /** Gives up on what waits for a leader when none comes. */
  const waitForLeader = (): void => {
    patience ??= setTimeout(() => {
      patience = null;
      if (tabs.getSnapshot().matches("handingOver")) {
        // This tab still has the pool: it either stays or somebody waits.
        waitForLeader();
        return;
      }
      for (const envelope of held.splice(0)) {
        answer(envelope.request, lostAnswer(envelope.id, "tab-unresponsive"));
      }
    }, NO_LEADER_MS);
  };
  const hold = (envelopes: Iterable<RequestEnvelope>): void => {
    held.push(...envelopes);
    if (held.length > 0) {
      waitForLeader();
    }
  };
  const takeHeld = (): RequestEnvelope[] => {
    if (patience) {
      clearTimeout(patience);
      patience = null;
    }
    return held.splice(0);
  };

  /** Asks this tab's worker something the link itself needs to know. */
  const askWorker = async (request: WorkerRequest): Promise<unknown> => {
    const { promise, resolve } = Promise.withResolvers<ResponseEnvelope>();
    toWorker(ownRequest(request, resolve), null);
    const response = await promise;
    if (!response.ok) {
      throw new Error(response.error);
    }
    return response.result;
  };

  /** Lets go of the lock; `null` while this tab does not hold it. */
  let unlock: (() => void) | null = null;
  const holdLock = async (takeover: boolean): Promise<void> => {
    if (tabs.getSnapshot().matches("alone")) {
      return;
    }
    const { promise, resolve } = Promise.withResolvers<null>();
    unlock = () => {
      resolve(null);
    };
    tabs.send({ takeover, type: "granted" });
    await promise;
  };
  /** Queues for the pool; whoever gets it after waiting takes it over. */
  const queueForLock = (): void => {
    locks
      ?.acquire(true, async () => {
        await holdLock(true);
      })
      .catch(() => null);
  };

  const tabs = createActor(
    createTabMachine({
      leaderGone: (leader, orderly) => {
        const lost: RequestEnvelope[] = [];
        const again: RequestEnvelope[] = [];
        for (const envelope of sent.values()) {
          const unsure = !orderly && envelope.request.type === "batch";
          (unsure ? lost : again).push(envelope);
        }
        sent.clear();
        hold(again);
        for (const envelope of lost) {
          answer(envelope.request, lostAnswer(envelope.id));
        }
        if (!orderly) {
          for (const project of visitors.keys()) {
            depart(project, leader);
          }
        }
      },
      letGo: () => {
        unlock?.();
        unlock = null;
      },
      lockWanted: async () =>
        // Without a lock to pass on (no Web Locks) every tab leads for itself.
        unlock !== null && ((await locks?.wanted()) ?? false),
      moveTo: (place) => {
        const reopened = [...opened.values()].map((request) =>
          ownRequest(request)
        );
        for (const envelope of [...reopened, ...takeHeld()]) {
          if (place === "leader") {
            ask(envelope);
          } else {
            toWorker(envelope, null);
          }
        }
      },
      queueForLock,
      releasePool: async () => {
        const released = await askWorker({ type: "release" });
        return released === true;
      },
      sayLead: (shared) => {
        channel.send({ kind: "lead", shared, tab });
      },
      sayResign: () => {
        // The other tabs ask the next leader again.
        askedMeanwhile.length = 0;
        channel.send({ kind: "resign", tab });
      },
      sayVacant: () => {
        channel.send({ kind: "vacant", tab });
      },
      startPool: async (takeover) =>
        isOnDisk(await askWorker({ takeover, type: "init" }))
          ? "disk"
          : "memory",
      stay: () => {
        for (const envelope of takeHeld()) {
          toWorker(envelope, null);
        }
        for (const { envelope, from } of askedMeanwhile.splice(0)) {
          toWorker(envelope, from);
        }
      },
    }),
    { input: { shown: shown() } }
  );

  const claim = async (): Promise<void> => {
    if (!locks) {
      tabs.send({ takeover: false, type: "granted" });
      return;
    }
    try {
      await locks.acquire(false, async (granted) => {
        if (granted) {
          await holdLock(false);
          return;
        }
        queueForLock();
      });
    } catch {
      // Web Locks that refuse (a sandboxed page): this tab simply leads.
      tabs.send({ takeover: false, type: "granted" });
    }
  };

  const hearAsk = (data: Extract<LinkMessage, { kind: "ask" }>): void => {
    const state = tabs.getSnapshot();
    if (state.hasTag("serving")) {
      toWorker(data, data.from);
    } else if (state.matches("handingOver")) {
      askedMeanwhile.push({ envelope: data, from: data.from });
    }
  };

  const changeListeners = new Map<string, Set<() => void>>();

  channel.listen((data) => {
    if (!isLinkMessage(data)) {
      return;
    }
    switch (data.kind) {
      case "ask": {
        hearAsk(data);
        return;
      }
      case "answer": {
        const envelope =
          data.to === tab ? sent.get(data.response.id) : undefined;
        if (envelope) {
          sent.delete(envelope.id);
          answer(envelope.request, data.response);
        }
        return;
      }
      case "who": {
        tabs.send({ type: "who" });
        sayShown();
        return;
      }
      case "lead": {
        tabs.send({ shared: data.shared, tab: data.tab, type: "lead" });
        return;
      }
      case "resign":
      case "vacant": {
        tabs.send({ tab: data.tab, type: data.kind });
        return;
      }
      case "changed": {
        for (const listener of changeListeners.get(data.project) ?? []) {
          listener();
        }
        return;
      }
      case "here":
      case "gone": {
        hearVisit(data);
        return;
      }
      case "seen": {
        tabs.send({ shown: data.shown, tab: data.tab, type: "seen" });
        break;
      }
      default: {
        break;
      }
    }
  });

  if (typeof document !== "undefined") {
    document.addEventListener("visibilitychange", () => {
      sayShown();
      tabs.send({ shown: shown(), type: "shown" });
    });
  }
  // A page kept for the back button is gone until it is shown again.
  if (typeof window !== "undefined") {
    window.addEventListener("pagehide", () => {
      sayOfAll("gone");
      channel.send({ kind: "seen", shown: false, tab });
      // The connections of a following tab live on in the leading one. A
      // folder's stay: the worker writes it after each change anyway.
      if (tabs.getSnapshot().matches("following")) {
        for (const [db, request] of opened) {
          if (request.type === "open") {
            tellLeader({ db, type: "close" });
          }
        }
      }
    });
    window.addEventListener("pageshow", (event) => {
      if (event.persisted) {
        sayOfAll("here");
        sayShown();
        if (tabs.getSnapshot().matches("following")) {
          for (const request of opened.values()) {
            if (request.type === "open") {
              ask(ownRequest(request));
            }
          }
        }
      }
    });
  }
  tabs.start();
  void claim();
  channel.send({ kind: "who" });
  sayShown();

  const port: WorkerPort = {
    addEventListener: (type, listener) => {
      listeners[type].push(listener);
    },
    postMessage: (envelope, transfer) => {
      const state = tabs.getSnapshot();
      if (staysHere(envelope.request) || state.hasTag("here")) {
        toWorker(envelope, null, transfer);
      } else if (state.matches("following")) {
        ask(envelope);
      } else {
        hold([envelope]);
      }
    },
  };

  return {
    announce: (project) => {
      channel.send({ kind: "changed", project });
    },
    onChange: (project, listener) => {
      const set = changeListeners.get(project) ?? new Set();
      set.add(listener);
      changeListeners.set(project, set);
      return () => {
        set.delete(listener);
      };
    },
    port,
    visit: (project, listener) => {
      const first = !visits.has(project);
      const set = visits.get(project) ?? new Set();
      set.add(listener);
      visits.set(project, set);
      listener(visitors.get(project)?.size ?? 0);
      if (first) {
        channel.send({ kind: "here", project, tab });
      }
      return () => {
        set.delete(listener);
        if (set.size === 0 && visits.get(project) === set) {
          visits.delete(project);
          channel.send({ kind: "gone", project, tab });
        }
      };
    },
  };
};

/** A `BroadcastChannel` of that name. */
export const browserChannel = (name: string): ChannelPort => {
  const channel = new BroadcastChannel(name);
  return {
    listen: (listener) => {
      channel.addEventListener("message", (event) => {
        listener(event.data);
      });
    },
    send: (message) => {
      // oxlint-disable-next-line unicorn/require-post-message-target-origin -- a BroadcastChannel takes no target origin
      channel.postMessage(message);
    },
  };
};

/** The browser's Web Locks for the pool, `null` where there are none. */
export const browserLocks = (): LockPort | null => {
  if (!("locks" in navigator)) {
    return null;
  }
  return {
    acquire: async (wait, hold) => {
      await navigator.locks.request(
        POOL_LOCK_NAME,
        { ifAvailable: !wait },
        async (lock) => {
          await hold(lock !== null);
        }
      );
    },
    wanted: async () => {
      const { pending = [] } = await navigator.locks.query();
      return pending.some((lock) => lock.name === POOL_LOCK_NAME);
    },
  };
};
