// Who keeps the database pool, as a state machine (ADR 004, ADR 018). It
// decides; `tab-link.ts` carries out what it decides (`TabEffects`).
//
//   seeking ──▶ following              another tab leads
//      │  ╲────▶ alone                 its databases are in memory only
//      ├──▶ starting ──▶ leading       the pool was free
//      └──▶ takingOver ──▶ leading     the pool was another tab's
//                 leading ──▶ handingOver ──▶ seeking
import { createAsyncLogic, setup, types } from "xstate";

/** Where the pool of a tab that leads keeps its databases. */
export type PoolPlace = "disk" | "memory";

/** What the machine has the link do. */
export interface TabEffects {
  /** Has the worker install the pool; rejects where it cannot. */
  startPool: (takeover: boolean) => Promise<PoolPlace>;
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

/** The context once the leader left without a word (closed or crashed). */
const withoutLeader = (context: TabContext): Partial<TabContext> => ({
  leader: null,
  shownTabs: context.shownTabs.filter((other) => other !== context.leader),
});

export const createTabMachine = (effects: TabEffects) =>
  setup({
    actors: {
      lockWanted: createAsyncLogic({
        run: async () => await effects.lockWanted(),
      }),
      releasePool: createAsyncLogic({
        run: async () => await effects.releasePool(),
      }),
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
        /** This tab came on screen or went off it. */
        shown: types<{ shown: boolean }>(),
      },
      input: types<{ shown: boolean }>(),
    },
  }).createMachine({
    context: ({ input }) => ({
      leader: null,
      shown: input.shown,
      shownTabs: [],
    }),
    id: "tab",
    initial: "seeking",
    on: {
      seen: ({ context, event }) => ({ context: withTab(context, event) }),
      shown: ({ event }) => ({ context: { shown: event.shown } }),
    },
    states: {
      /** No tab leads that this one knows of; it waits in line for the lock. */
      seeking: {
        on: {
          granted: ({ event }, enq) => {
            if (event.takeover) {
              return { target: "takingOver" };
            }
            enq(effects.moveTo, "worker");
            return { target: "starting" };
          },
          lead: ({ event }, enq) => {
            if (!event.shared) {
              enq(effects.moveTo, "worker");
              return { target: "alone" };
            }
            enq(effects.moveTo, "leader");
            return { context: { leader: event.tab }, target: "following" };
          },
        },
      },
      /** Another tab leads; this one still waits in line for the lock. */
      following: {
        on: {
          granted: ({ context, event }, enq) => {
            if (event.takeover) {
              return { target: "takingOver" };
            }
            enq(effects.leaderGone, context.leader ?? "", false);
            enq(effects.moveTo, "worker");
            return { context: withoutLeader(context), target: "starting" };
          },
          lead: ({ context, event }, enq) => {
            if (event.tab === context.leader) {
              return {};
            }
            enq(effects.leaderGone, context.leader ?? "", false);
            if (!event.shared) {
              enq(effects.moveTo, "worker");
              return { context: withoutLeader(context), target: "alone" };
            }
            enq(effects.moveTo, "leader");
            return {
              context: { ...withoutLeader(context), leader: event.tab },
            };
          },
          resign: ({ context, event }, enq) => {
            if (event.tab !== context.leader) {
              return {};
            }
            enq(effects.leaderGone, event.tab, true);
            return { context: { leader: null }, target: "seeking" };
          },
          vacant: ({ context }, enq) => {
            enq(effects.leaderGone, context.leader ?? "", false);
            return { context: withoutLeader(context), target: "seeking" };
          },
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
          onError: { target: "broken" },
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
              settle: ({ context }, enq) => {
                if (context.leader !== null) {
                  enq(effects.leaderGone, context.leader, false);
                }
                return {
                  context: withoutLeader(context),
                  target: "installing",
                };
              },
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
              stepBack: (_, enq) => {
                enq(effects.letGo);
                enq(effects.queueForLock);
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
          fresh: { after: { cooldown: { target: "settled" } } },
          settled: {
            on: {
              seen: ({ context, event }) => {
                const next = withTab(context, event);
                return shouldLeave({ ...context, ...next })
                  ? { context: next, target: "checking" }
                  : { context: next };
              },
              shown: ({ context, event }) => {
                const next = { shown: event.shown };
                return shouldLeave({ ...context, ...next })
                  ? { context: next, target: "checking" }
                  : { context: next };
              },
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
          },
        },
        tags: ["here", "serving"],
      },
      /** The worker lets go of the pool; nothing may reach it meanwhile. */
      handingOver: {
        invoke: {
          onDone: ({ event }, enq) => {
            // Databases in memory cannot move, nor a folder that cannot be
            // written now: then this tab keeps leading.
            if (!event.output) {
              enq(effects.stay);
              return { target: "leading.settled" };
            }
            enq(effects.sayResign);
            enq(effects.letGo);
            enq(effects.queueForLock);
            return { target: "seeking" };
          },
          onError: (_, enq) => {
            enq(effects.stay);
            return { target: "leading.settled" };
          },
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
       * asks; the lock goes to a tab where it may.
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
            enq(effects.queueForLock);
            enq(effects.moveTo, "leader");
            return { context: { leader: event.tab }, target: "following" };
          },
        },
        tags: ["here"],
      },
    },
  });
