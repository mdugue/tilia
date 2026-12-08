// Several tabs, one database (ADR 004). The pool of `opfs-sahpool` holds
// its files open, so it can belong to one tab only. Every tab runs its
// own SQLite worker; the tab that holds the Web Lock `POOL_LOCK_NAME` leads
// and keeps the pool in its worker, and the other tabs send their requests
// for it over a BroadcastChannel. When the leading tab closes, the next one
// in line takes over; when it is hidden while another tab waits, it hands
// the pool on (a phone stops hidden tabs). Databases held in memory (folder
// mode) stay in the tab's own worker.
import type {
  RequestEnvelope,
  ResponseEnvelope,
  WorkerRequest,
} from "./protocol";
import { isResponseEnvelope, POOL_LOCK_NAME } from "./protocol";
import type { WorkerPort } from "./rpc";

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
  | { kind: "lead"; tab: string }
  | { kind: "resign"; tab: string }
  | { kind: "changed"; project: string };

export interface TabLink {
  /** What the RPC client talks to, in place of the worker. */
  port: WorkerPort;
  /** Tells the other tabs that a change to `project` was stored. */
  announce: (project: string) => void;
  /** Calls `listener` when another tab stored a change to `project`. */
  onChange: (project: string, listener: () => void) => () => void;
}

interface LinkOptions {
  worker: WorkerPort;
  channel: ChannelPort;
  /** `null` where the browser has no Web Locks: this tab simply leads. */
  locks: LockPort | null;
  /** The tab's own name on the channel. */
  tab?: string;
}

type Listener = (event: { data?: unknown; message?: string }) => void;

const LINK_KINDS = new Set([
  "ask",
  "answer",
  "who",
  "lead",
  "resign",
  "changed",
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

/** Requests the tab's own worker answers: databases held in memory and files. */
const staysHere = (request: WorkerRequest, local: Set<number>): boolean => {
  switch (request.type) {
    case "openBytes":
    case "readFile":
    case "writeFile": {
      return true;
    }
    case "query":
    case "batch":
    case "export":
    case "close": {
      return local.has(request.db);
    }
    case "open":
    case "import":
    case "deleteFile":
    case "init":
    case "release": {
      return false;
    }
    default: {
      return false;
    }
  }
};

/**
 * A batch sent to a tab that then closed may or may not have been stored;
 * sending it again could store it twice, so it fails instead.
 */
const lostAnswer = (id: number): ResponseEnvelope => ({
  error: "The tab that held the database closed while a change was stored.",
  id,
  name: "TabClosedError",
  ok: false,
});

export const createTabLink = ({
  worker,
  channel,
  locks,
  tab = crypto.randomUUID(),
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

  let leading = false;
  /** Between deciding to hand the pool on and having done it. */
  let stepping = false;
  let leader: string | null = null;
  /** The last leader let go in order: whatever it left unanswered, it never ran. */
  let resigned = false;
  let letGo: (() => void) | null = null;
  /** Only a pool on disk can go to another tab; one in memory would be lost. */
  let movable = false;

  /** Connections of this tab: in its own worker, or in the pool by file. */
  const local = new Set<number>();
  const pooled = new Map<number, string>();
  /** Sent to the leading tab and not answered yet. */
  const sent = new Map<number, RequestEnvelope>();
  /** Waiting for a tab to lead. */
  const held: RequestEnvelope[] = [];
  /** Requests of the link itself (ids below 0): what to do with the answer. */
  const own = new Map<number, (response: ResponseEnvelope) => void>();
  let nextOwnId = -1;

  /** Keeps track of the connections, so a new leader can open them again. */
  const settle = (request: WorkerRequest, response: ResponseEnvelope): void => {
    if (request.type === "open" && response.ok) {
      pooled.set(request.db, request.file);
    } else if (request.type === "close") {
      pooled.delete(request.db);
      local.delete(request.db);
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

  const ask = (envelope: RequestEnvelope): void => {
    sent.set(envelope.id, envelope);
    channel.send({ from: tab, kind: "ask", ...envelope });
  };

  /**
   * What goes to a new leader: the connections opened in the pool first,
   * then what the last one left unanswered, then what waited.
   */
  const carryOver = (): RequestEnvelope[] => {
    const again: RequestEnvelope[] = [...pooled].map(([db, file]) =>
      ownRequest({ db, file, type: "open" })
    );
    for (const envelope of sent.values()) {
      if (resigned || envelope.request.type !== "batch") {
        again.push(envelope);
      } else {
        answer(envelope.request, lostAnswer(envelope.id));
      }
    }
    again.push(...held);
    sent.clear();
    held.length = 0;
    resigned = false;
    return again;
  };

  const follow = (next: string): void => {
    leader = next;
    for (const envelope of carryOver()) {
      ask(envelope);
    }
  };

  const lead = (takeover: boolean): void => {
    leading = true;
    leader = tab;
    const again = carryOver();
    toWorker(
      ownRequest({ takeover, type: "init" }, (response) => {
        movable = response.ok && isOnDisk(response.result);
      }),
      null
    );
    for (const envelope of again) {
      toWorker(envelope, null);
    }
    channel.send({ kind: "lead", tab });
  };

  const holdAsLeader = async (takeover: boolean): Promise<void> => {
    const { promise, resolve } = Promise.withResolvers<null>();
    letGo = () => {
      resolve(null);
    };
    lead(takeover);
    await promise;
  };

  const claim = async (): Promise<void> => {
    if (!locks) {
      lead(false);
      return;
    }
    await locks.acquire(false, async (granted) => {
      if (granted) {
        await holdAsLeader(false);
        return;
      }
      void locks.acquire(true, async () => {
        await holdAsLeader(true);
      });
    });
  };

  /** Hands the pool on to a tab that waits for it. */
  const resign = (): void => {
    stepping = true;
    toWorker(
      ownRequest({ type: "release" }, (response) => {
        stepping = false;
        // Databases in memory cannot move: then this tab keeps leading.
        if (!(response.ok && response.result === true)) {
          for (const envelope of held.splice(0)) {
            toWorker(envelope, null);
          }
          return;
        }
        leading = false;
        leader = null;
        resigned = true;
        channel.send({ kind: "resign", tab });
        letGo?.();
        letGo = null;
        void locks?.acquire(true, async () => {
          await holdAsLeader(true);
        });
      }),
      null
    );
  };

  const resignWhenHidden = async (): Promise<void> => {
    if (
      document.visibilityState === "hidden" &&
      leading &&
      movable &&
      !stepping &&
      (await locks?.wanted())
    ) {
      resign();
    }
  };

  const changeListeners = new Map<string, Set<() => void>>();

  channel.listen((data) => {
    if (!isLinkMessage(data)) {
      return;
    }
    switch (data.kind) {
      case "ask": {
        // While handing over, a question waits for the next leader.
        if (leading && !stepping) {
          toWorker(data, data.from);
        }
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
        if (leading) {
          channel.send({ kind: "lead", tab });
        }
        return;
      }
      case "lead": {
        if (!leading && data.tab !== leader) {
          follow(data.tab);
        }
        return;
      }
      case "resign": {
        if (data.tab === leader) {
          leader = null;
          resigned = true;
        }
        return;
      }
      case "changed": {
        for (const listener of changeListeners.get(data.project) ?? []) {
          listener();
        }
        break;
      }
      default: {
        break;
      }
    }
  });

  if (typeof document !== "undefined") {
    document.addEventListener("visibilitychange", () => {
      void resignWhenHidden();
    });
  }
  void claim();
  channel.send({ kind: "who" });

  const port: WorkerPort = {
    addEventListener: (type, listener) => {
      listeners[type].push(listener);
    },
    postMessage: (envelope, transfer) => {
      const { request } = envelope;
      if (request.type === "openBytes") {
        local.add(request.db);
      }
      if (staysHere(request, local) || (leading && !stepping)) {
        toWorker(envelope, null, transfer);
      } else if (leader !== null && !leading) {
        ask(envelope);
      } else {
        held.push(envelope);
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
