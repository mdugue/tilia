// Several tabs, one database (ADR 004). The pool of `opfs-sahpool` holds
// its files open, so it can belong to one tab only. Every tab runs its
// own SQLite worker; the tab that holds the Web Lock `POOL_LOCK_NAME` leads
// and keeps the pool in its worker, and the other tabs send their requests
// for it over a BroadcastChannel. When the leading tab closes, the next one
// in line takes over; when it is hidden while another tab waits, it hands
// the pool on (a phone stops hidden tabs). The databases of project folders
// live in the leading tab's worker too, so that there is one copy of each.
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
  /** `shared`: the databases are on disk, so other tabs may use them. */
  | { kind: "lead"; tab: string; shared: boolean }
  | { kind: "resign"; tab: string }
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
/** How long the channel gets to deliver what a resigning leader said. */
const HANDOVER_SETTLE_MS = 100;
/** How long a tab that took the pool over keeps it before handing it on. */
const HANDOVER_COOLDOWN_MS = 5000;

const pause = async (ms: number): Promise<void> => {
  const { promise, resolve } = Promise.withResolvers<null>();
  setTimeout(() => {
    resolve(null);
  }, ms);
  await promise;
};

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

  let leading = false;
  /** Between deciding to hand the pool on and having done it. */
  let stepping = false;
  let leader: string | null = null;
  /** The last leader let go in order: whatever it left unanswered, it never ran. */
  let resigned = false;
  let letGo: (() => void) | null = null;
  /** Only a pool on disk can go to another tab; one in memory would be lost. */
  let movable = false;
  /** The leader's databases are in memory: this tab keeps its own. */
  let alone = false;
  /** This tab leads and knows whether its pool is on disk. */
  let ready = false;
  /** When this tab last took the pool over from another. */
  let tookOverAt = 0;
  let noLeader: ReturnType<typeof setTimeout> | null = null;

  /** How this tab opened its connections, to open them again elsewhere. */
  const opened = new Map<number, WorkerRequest>();
  /** Sent to the leading tab and not answered yet. */
  const sent = new Map<number, RequestEnvelope>();
  /** Waiting for a tab to lead. */
  const held: RequestEnvelope[] = [];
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
      if (route.to !== null) {
        routes.delete(workerId);
        channel.send({
          kind: "answer",
          response: {
            error: `Database worker failed: ${event.message ?? "unknown error"}`,
            id: route.id,
            name: "DatabaseWorkerError",
            ok: false,
          },
          to: route.to,
        });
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
  /** The other tabs on screen: one of them should lead, not a hidden one. */
  const shownTabs = new Set<string>();
  const sayShown = (): void => {
    channel.send({ kind: "seen", shown: shown(), tab });
  };

  /** A leader that is followed without having resigned closed or crashed. */
  const leftWithoutWord = (next: string): void => {
    if (leader === null || leader === next || leader === tab || resigned) {
      return;
    }
    shownTabs.delete(leader);
    for (const project of visitors.keys()) {
      depart(project, leader);
    }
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

  /**
   * What goes to a new leader: the connections of this tab first,
   * then what the last one left unanswered, then what waited.
   */
  const carryOver = (): RequestEnvelope[] => {
    const again: RequestEnvelope[] = [...opened.values()].map((request) =>
      ownRequest(request)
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
    leftWithoutWord(next);
    leader = next;
    for (const envelope of carryOver()) {
      ask(envelope);
    }
  };

  const foundLeader = (): void => {
    if (noLeader) {
      clearTimeout(noLeader);
      noLeader = null;
    }
  };

  const lead = (takeover: boolean): void => {
    foundLeader();
    leftWithoutWord(tab);
    leading = true;
    ready = false;
    leader = tab;
    tookOverAt = takeover ? Date.now() : 0;
    const again = carryOver();
    toWorker(
      ownRequest({ takeover, type: "init" }, (response) => {
        movable = response.ok && isOnDisk(response.result);
        ready = true;
        channel.send({ kind: "lead", shared: movable, tab });
        void handOver();
      }),
      null
    );
    for (const envelope of again) {
      toWorker(envelope, null);
    }
  };

  /**
   * The leader keeps its databases in memory (no lasting storage in this
   * browser): they would be gone with it, so this tab keeps its own.
   */
  const goAlone = (): void => {
    foundLeader();
    alone = true;
    leading = true;
    leader = tab;
    for (const envelope of carryOver()) {
      toWorker(envelope, null);
    }
  };

  const holdAsLeader = async (takeover: boolean): Promise<void> => {
    if (alone) {
      return;
    }
    // A resign sent just before the lock came free may still be on its way.
    if (takeover) {
      await pause(HANDOVER_SETTLE_MS);
    }
    const { promise, resolve } = Promise.withResolvers<null>();
    letGo = () => {
      resolve(null);
    };
    lead(takeover);
    await promise;
  };

  /** Queues for the pool; whoever gets it after waiting takes it over. */
  const waitToLead = (): void => {
    locks
      ?.acquire(true, async () => {
        await holdAsLeader(true);
      })
      .catch(() => null);
  };

  const claim = async (): Promise<void> => {
    if (!locks) {
      lead(false);
      return;
    }
    try {
      await locks.acquire(false, async (granted) => {
        if (granted) {
          await holdAsLeader(false);
          return;
        }
        waitToLead();
      });
    } catch {
      // Web Locks that refuse (a sandboxed page): this tab simply leads.
      if (!leading) {
        lead(false);
      }
    }
  };

  /** What other tabs asked while this one was handing the pool on. */
  const askedMeanwhile: { envelope: RequestEnvelope; from: string }[] = [];

  /** Hands the pool on to a tab that waits for it. */
  const resign = (): void => {
    stepping = true;
    toWorker(
      ownRequest({ type: "release" }, (response) => {
        stepping = false;
        const asked = askedMeanwhile.splice(0);
        // Databases in memory cannot move, nor a folder that cannot be
        // written now: then this tab keeps leading and answers after all.
        if (!(response.ok && response.result === true)) {
          for (const envelope of held.splice(0)) {
            toWorker(envelope, null);
          }
          for (const { envelope, from } of asked) {
            toWorker(envelope, from);
          }
          return;
        }
        // Otherwise the other tabs ask the next leader again.
        leading = false;
        ready = false;
        leader = null;
        resigned = true;
        channel.send({ kind: "resign", tab });
        letGo?.();
        letGo = null;
        waitToLead();
      }),
      null
    );
  };

  /**
   * A hidden tab may be stopped (a phone does that), so it leads only while
   * no other tab is on screen. The lock may go to another hidden tab first,
   * which then hands it on in turn.
   */
  // Without a lock to pass on (no Web Locks) every tab leads for itself.
  const mayHandOver = (): boolean =>
    !shown() &&
    leading &&
    letGo !== null &&
    movable &&
    !stepping &&
    shownTabs.size > 0 &&
    Date.now() - tookOverAt > HANDOVER_COOLDOWN_MS;

  const handOver = async (): Promise<void> => {
    // A tab on screen that is not waiting (gone without a word) gets nothing.
    if (mayHandOver() && (await locks?.wanted()) && mayHandOver()) {
      resign();
    }
  };

  const hearAsk = (data: Extract<LinkMessage, { kind: "ask" }>): void => {
    if (alone) {
      return;
    }
    if (leading && stepping) {
      askedMeanwhile.push({ envelope: data, from: data.from });
    } else if (leading) {
      toWorker(data, data.from);
    }
  };

  const hearLead = (data: Extract<LinkMessage, { kind: "lead" }>): void => {
    if (leading || data.tab === leader) {
      return;
    }
    if (data.shared) {
      foundLeader();
      follow(data.tab);
    } else {
      goAlone();
    }
  };

  const hearSeen = (data: Extract<LinkMessage, { kind: "seen" }>): void => {
    if (data.shown) {
      shownTabs.add(data.tab);
      void handOver();
    } else {
      shownTabs.delete(data.tab);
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
        if (leading && ready) {
          channel.send({ kind: "lead", shared: movable, tab });
        }
        sayShown();
        return;
      }
      case "lead": {
        hearLead(data);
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
        return;
      }
      case "here":
      case "gone": {
        hearVisit(data);
        return;
      }
      case "seen": {
        hearSeen(data);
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
      void handOver();
    });
  }
  // A page kept for the back button is gone until it is shown again.
  if (typeof window !== "undefined") {
    window.addEventListener("pagehide", () => {
      sayOfAll("gone");
      channel.send({ kind: "seen", shown: false, tab });
      // The connections of a following tab live on in the leading one. A
      // folder's stay: the worker writes it after each change anyway.
      if (!leading) {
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
        if (!leading) {
          for (const request of opened.values()) {
            if (request.type === "open") {
              ask(ownRequest(request));
            }
          }
        }
      }
    });
  }
  void claim();
  channel.send({ kind: "who" });
  sayShown();

  /** Gives up on what waits for a leader when none comes. */
  const waitForLeader = (): void => {
    noLeader ??= setTimeout(() => {
      noLeader = null;
      if (leader === null) {
        for (const envelope of held.splice(0)) {
          answer(envelope.request, lostAnswer(envelope.id, "tab-unresponsive"));
        }
      }
    }, NO_LEADER_MS);
  };

  const port: WorkerPort = {
    addEventListener: (type, listener) => {
      listeners[type].push(listener);
    },
    postMessage: (envelope, transfer) => {
      if (staysHere(envelope.request) || (leading && !stepping)) {
        toWorker(envelope, null, transfer);
      } else if (leader !== null && !leading) {
        ask(envelope);
      } else {
        held.push(envelope);
        waitForLeader();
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
