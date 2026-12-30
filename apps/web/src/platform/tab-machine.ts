// Who keeps the database pool, as a state machine (ADR 004, ADR 018). It
// decides; `tab-link.ts` carries out what it decides (`TabEffects`).
//
//   seeking ──▶ following              another tab leads
//      │  ╲────▶ alone                 its databases are in memory only
//      ├──▶ starting ──▶ leading       the pool was free
//      └──▶ takingOver ──▶ leading     the pool was another tab's
//                 leading ──▶ handingOver ──▶ seeking
import { createAsyncLogic, setup, types } from "xstate";

import type { Persistence } from "./protocol";

/** What the machine has the link do. */
export interface TabEffects {
  /** Has the worker install the pool; rejects where it cannot. */
  startPool: (takeover: boolean) => Promise<Persistence>;
  /** Has the worker let the pool go; `false` when that would lose something. */
  releasePool: () => Promise<boolean>;
  /** Whether another tab waits for the lock this one holds. */
  lockWanted: () => Promise<boolean>;
  /** Lets go of the lock, if this tab holds it. */
  letGo: () => void;
  /** Queues for the lock. */
  queueForLock: () => void;
  /** This tab leads; `shared` when the others may use its databases. */
  sayLead: (shared: boolean) => void;
  /** This tab let the pool go in order. */
  sayResign: () => void;
  /** Nobody leads for now: this tab holds the lock without the pool. */
  sayVacant: () => void;
  /**
   * The leader is gone. After an orderly goodbye what it left unanswered
   * never ran; after none nobody knows, so changes under way have failed.
   */
  leaderGone: (leader: string, orderly: boolean) => void;
  /** Opens this tab's connections there and sends what waited. */
  moveTo: (place: "leader" | "worker") => void;
  /** The pool stays after all: sends what waited meanwhile to the worker. */
  stay: () => void;
}

/** How long the channel gets to deliver what a resigning leader said. */
export const HANDOVER_SETTLE_MS = 100;
/** How long a tab that took the pool over keeps it before handing it on. */
export const HANDOVER_COOLDOWN_MS = 5000;
/** How long a tab that got no pool waits before the next in line may try. */
export const STEP_BACK_MS = 1000;

interface TabContext {
  /** Whether the worker of this tab can take the pool. */
  able: boolean;
  /** The tab this one sends its requests to. */
  leader: string | null;
  /** Whether this tab is on screen. */
  shown: boolean;
  /** The other tabs on screen: one of them should lead, not a hidden one. */
  shownTabs: readonly string[];
}

const withTab = (
  { shownTabs }: TabContext,
  { shown, tab }: { shown: boolean; tab: string }
): Pick<TabContext, "shownTabs"> => {
  const others = shownTabs.filter((other) => other !== tab);
  return { shownTabs: shown ? [...others, tab] : others };
};

/** A hidden tab may be stopped (a phone does that), so it should not lead. */
const shouldLeave = ({
  shown,
  shownTabs,
}: Pick<TabContext, "shown" | "shownTabs">): boolean =>
  !shown && shownTabs.length > 0;

type Enqueue = <Args extends unknown[]>(
  effect: (...args: Args) => void,
  ...args: Args
) => void;

/** What is new, and whether it is a reason to hand the pool on. */
const reconsider = (context: TabContext, news: Partial<TabContext>) =>
  shouldLeave({ ...context, ...news })
    ? { context: news, target: "checking" }
    : { context: news };

export const createTabMachine = (effects: TabEffects) => {
  /** The leader, if there was one, left without a word (closed or crashed). */
  const dropLeader = (
    { leader, shownTabs }: TabContext,
    enq: Enqueue
  ): Partial<TabContext> => {
    if (leader !== null) {
      enq(effects.leaderGone, leader, false);
    }
    return {
      leader: null,
      shownTabs: shownTabs.filter((other) => other !== leader),
    };
  };

  /** The lock came to a tab that waited in line for it. */
  const granted = (
    { context, event }: { context: TabContext; event: { takeover: boolean } },
    enq: Enqueue
  ) => {
    if (!context.able) {
      enq(effects.letGo);
      return {};
    }
    if (event.takeover) {
      return { target: "takingOver" };
    }
    const next = dropLeader(context, enq);
    enq(effects.moveTo, "worker");
    return { context: next, target: "starting" };
  };

  /** Another tab leads from now on. */
  const lead = (
    {
      context,
      event,
    }: { context: TabContext; event: { shared: boolean; tab: string } },
    enq: Enqueue
  ) => {
    if (event.tab === context.leader) {
      return {};
    }
    const next = dropLeader(context, enq);
    if (!event.shared) {
      enq(effects.moveTo, "worker");
      return { context: next, target: "alone" };
    }
    enq(effects.moveTo, "leader");
    return { context: { ...next, leader: event.tab }, target: "following" };
  };

  /** The pool did not move: this tab keeps leading. */
  const stay = (_: unknown, enq: Enqueue) => {
    enq(effects.stay);
    return { target: "leading.settled" };
  };

  return setup({
    actors: {
      lockWanted: createAsyncLogic({ run: effects.lockWanted }),
      releasePool: createAsyncLogic({ run: effects.releasePool }),
      startPool: createAsyncLogic({
        run: async ({ input }: { input: { takeover: boolean } }) =>
          await effects.startPool(input.takeover),
      }),
    },
    delays: {
      cooldown: HANDOVER_COOLDOWN_MS,
      settle: HANDOVER_SETTLE_MS,
      stepBack: STEP_BACK_MS,
    },
    schemas: {
      context: types<TabContext>(),
      events: {
        /** The lock is this tab's; `takeover` when it had to wait for it. */
        granted: types<{ takeover: boolean }>(),
        /** What the other tabs say: see `LinkMessage`. */
        lead: types<{ shared: boolean; tab: string }>(),
        resign: types<{ tab: string }>(),
        seen: types<{ shown: boolean; tab: string }>(),
        vacant: types<{ tab: string }>(),
        who: types<object>(),
        /** The worker of this tab did not load: it never answers. */
        workerFailed: types<object>(),
        /** This tab came on screen or went off it. */
        shown: types<{ shown: boolean }>(),
      },
      input: types<{ shown: boolean }>(),
    },
  }).createMachine({
    context: ({ input }) => ({
      able: true,
      leader: null,
      shown: input.shown,
      shownTabs: [],
    }),
    id: "tab",
    initial: "seeking",
    on: {
      // Only a tab in line has a use for the lock; any other passes it on.
      granted: (_, enq) => {
        enq(effects.letGo);
      },
      seen: ({ context, event }) => ({ context: withTab(context, event) }),
      shown: ({ event }) => ({ context: { shown: event.shown } }),
      workerFailed: () => ({ context: { able: false } }),
    },
    states: {
      /** No tab leads that this one knows of; it waits in line for the lock. */
      seeking: { on: { granted, lead } },
      /** Another tab leads; this one still waits in line for the lock. */
      following: {
        on: {
          granted,
          lead,
          resign: ({ context, event }, enq) => {
            if (event.tab !== context.leader) {
              return {};
            }
            enq(effects.leaderGone, event.tab, true);
            return { context: { leader: null }, target: "seeking" };
          },
          vacant: ({ context }, enq) => ({
            context: dropLeader(context, enq),
            target: "seeking",
          }),
        },
      },
      /** The lock was free: the worker installs the pool for the first time. */
      starting: {
        invoke: {
          input: { takeover: false },
          onDone: ({ context, event }) => {
            if (event.output === "memory") {
              return { target: "inMemory" };
            }
            return {
              target: shouldLeave(context)
                ? "leading.checking"
                : "leading.settled",
            };
          },
          onError: () => ({ context: { able: false }, target: "broken" }),
          src: "startPool",
        },
        tags: ["here"],
      },
      /** The lock came from another tab: its pool has to follow. */
      takingOver: {
        initial: "settling",
        states: {
          /** A goodbye sent just before the lock came may still be on its way. */
          settling: {
            after: {
              settle: ({ context }, enq) => ({
                context: dropLeader(context, enq),
                target: "installing",
              }),
            },
            on: {
              resign: ({ context, event }, enq) => {
                if (event.tab !== context.leader) {
                  return {};
                }
                enq(effects.leaderGone, event.tab, true);
                return { context: { leader: null } };
              },
            },
          },
          installing: {
            invoke: {
              input: { takeover: true },
              onDone: ({ event }, enq) => {
                enq(effects.moveTo, "worker");
                return {
                  target:
                    event.output === "memory"
                      ? "#tab.inMemory"
                      : "#tab.leading",
                };
              },
              onError: { target: "steppingBack" },
              src: "startPool",
            },
          },
          /**
           * The databases are on disk, only not at hand. Nobody may go on
           * without them (an empty database in memory would take in what is
           * lost with the tab), so the next in line tries, or this tab again.
           */
          steppingBack: {
            after: {
              stepBack: ({ context }, enq) => {
                enq(effects.letGo);
                if (context.able) {
                  enq(effects.queueForLock);
                }
                return { target: "#tab.seeking" };
              },
            },
            entry: (_, enq) => {
              enq(effects.sayVacant);
            },
          },
        },
      },
      /** The pool on disk is in this tab's worker, for all tabs. */
      leading: {
        entry: (_, enq) => {
          enq(effects.sayLead, true);
        },
        initial: "fresh",
        on: {
          who: (_, enq) => {
            enq(effects.sayLead, true);
          },
        },
        states: {
          /** Just taken over: the pool does not go on at once. */
          fresh: {
            after: {
              cooldown: ({ context }) => ({
                target: shouldLeave(context) ? "checking" : "settled",
              }),
            },
          },
          settled: {
            on: {
              seen: ({ context, event }) =>
                reconsider(context, withTab(context, event)),
              shown: ({ context, event }) =>
                reconsider(context, { shown: event.shown }),
            },
          },
          /** Hidden while others are on screen: does one of them wait? */
          checking: {
            invoke: {
              onDone: ({ context, event }) => ({
                // A tab on screen that is not waiting (gone without a word)
                // gets nothing.
                target:
                  event.output && shouldLeave(context)
                    ? "#tab.handingOver"
                    : "settled",
              }),
              onError: { target: "settled" },
              src: "lockWanted",
            },
            on: {
              // The answer under way may be older than this news.
              seen: ({ context, event }) => ({
                context: withTab(context, event),
                reenter: true,
                target: "checking",
              }),
            },
          },
        },
        tags: ["here"],
      },
      /** The worker lets go of the pool; nothing may reach it meanwhile. */
      handingOver: {
        invoke: {
          onDone: ({ event }, enq) => {
            // Databases in memory cannot move: then this tab keeps leading.
            if (!event.output) {
              return stay(null, enq);
            }
            enq(effects.sayResign);
            enq(effects.letGo);
            enq(effects.queueForLock);
            return { target: "seeking" };
          },
          onError: stay,
          src: "releasePool",
        },
      },
      /**
       * This browser gives no lasting storage: the databases would be gone
       * with this tab, so each tab keeps its own.
       */
      inMemory: {
        entry: (_, enq) => {
          enq(effects.sayLead, false);
        },
        on: {
          who: (_, enq) => {
            enq(effects.sayLead, false);
          },
        },
        tags: ["here"],
      },
      /** As `inMemory`, in a tab that another one told so. */
      alone: { tags: ["here"] },
      /**
       * SQLite did not start in this tab. Its worker says why to whoever
       * asks; the lock goes to a tab where it may, for good.
       */
      broken: {
        entry: (_, enq) => {
          enq(effects.letGo);
        },
        on: {
          lead: ({ event }, enq) => {
            if (!event.shared) {
              return {};
            }
            enq(effects.moveTo, "leader");
            return { context: { leader: event.tab }, target: "following" };
          },
        },
        tags: ["here"],
      },
    },
  });
};
