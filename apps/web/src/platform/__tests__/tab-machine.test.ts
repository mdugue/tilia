import { expect, test } from "bun:test";

import { createActor, SimulatedClock } from "xstate";

import {
  createTabMachine,
  HANDOVER_COOLDOWN_MS,
  HANDOVER_SETTLE_MS,
  STEP_BACK_MS,
} from "../tab-machine";
import type { TabEffects } from "../tab-machine";

const LEAD_A = { shared: true, tab: "a", type: "lead" } as const;
const SEEN_B = { shown: true, tab: "b", type: "seen" } as const;

const settle = async (): Promise<void> => {
  await Bun.sleep(0);
};

/** The machine with a worker and other tabs that answer as told. */
const createTab = ({
  shown = true,
  startPool = async () => await Promise.resolve("opfs"),
  releasePool = async () => await Promise.resolve(true),
  lockWanted = async () => await Promise.resolve(true),
}: Partial<Pick<TabEffects, "startPool" | "releasePool" | "lockWanted">> & {
  shown?: boolean;
} = {}) => {
  const did: string[] = [];
  const clock = new SimulatedClock();
  const tab = createActor(
    createTabMachine({
      leaderGone: (leader, orderly) => {
        did.push(`${leader} gone${orderly ? " in order" : ""}`);
      },
      letGo: () => {
        did.push("let go");
      },
      lockWanted,
      moveTo: (place) => {
        did.push(`move to ${place}`);
      },
      queueForLock: () => {
        did.push("queue");
      },
      releasePool,
      sayLead: (shared) => {
        did.push(shared ? "lead" : "lead alone");
      },
      sayResign: () => {
        did.push("resign");
      },
      sayVacant: () => {
        did.push("vacant");
      },
      startPool,
      stay: () => {
        did.push("stay");
      },
    }),
    { clock, input: { shown } }
  ).start();
  return {
    did,
    pass: async (ms: number) => {
      clock.increment(ms);
      await settle();
    },
    state: () => tab.getSnapshot(),
    tab,
  };
};

const fail = async (): Promise<never> =>
  await Promise.reject(new Error("The pool is held elsewhere."));

test("a goodbye that arrives after the lock still counts as orderly", async () => {
  const { did, pass, state, tab } = createTab();
  tab.send(LEAD_A);
  tab.send({ takeover: true, type: "granted" });
  expect(state().matches({ takingOver: "settling" })).toBe(true);
  tab.send({ tab: "a", type: "resign" });
  await pass(HANDOVER_SETTLE_MS);

  expect(state().matches("leading")).toBe(true);
  expect(did).toEqual([
    "move to leader",
    "a gone in order",
    "move to worker",
    "lead",
  ]);
});

test("without the pool a tab says so, and never that the databases are not shared", async () => {
  const { did, pass, state, tab } = createTab({ startPool: fail });
  tab.send(LEAD_A);
  tab.send({ takeover: true, type: "granted" });
  await pass(HANDOVER_SETTLE_MS);

  expect(state().matches({ takingOver: "steppingBack" })).toBe(true);
  await pass(STEP_BACK_MS);
  expect(state().matches("seeking")).toBe(true);
  expect(did).toEqual([
    "move to leader",
    "a gone",
    "vacant",
    "let go",
    "queue",
  ]);
});

test("a tab whose SQLite does not start leaves the lock to another", async () => {
  const { did, state, tab } = createTab({ startPool: fail });
  tab.send({ takeover: false, type: "granted" });
  await settle();
  expect(state().matches("broken")).toBe(true);
  expect(did.at(-1)).toBe("let go");

  tab.send({ shared: true, tab: "b", type: "lead" });
  expect(state().matches("following")).toBe(true);
});

test("databases in memory are kept to the tab", async () => {
  const { did, state, tab } = createTab({
    shown: false,
    startPool: async () => await Promise.resolve("memory"),
  });
  tab.send({ takeover: false, type: "granted" });
  await settle();
  tab.send(SEEN_B);
  await settle();
  expect(state().matches("inMemory")).toBe(true);
  expect(did.at(-1)).toBe("lead alone");
});

test("a hidden tab keeps a pool it just took over for a while", async () => {
  const { pass, state, tab } = createTab({ shown: false });
  tab.send({ takeover: true, type: "granted" });
  await pass(HANDOVER_SETTLE_MS);
  tab.send(SEEN_B);
  await settle();
  expect(state().matches({ leading: "fresh" })).toBe(true);

  await pass(HANDOVER_COOLDOWN_MS);
  expect(state().matches("seeking")).toBe(true);
});

test("a tab that comes back on screen before the answer keeps the pool", async () => {
  const wanted = Promise.withResolvers<boolean>();
  const { state, tab } = createTab({
    lockWanted: async () => await wanted.promise,
    shown: false,
  });
  tab.send({ takeover: false, type: "granted" });
  await settle();
  tab.send(SEEN_B);
  expect(state().matches({ leading: "checking" })).toBe(true);
  tab.send({ shown: true, type: "shown" });
  wanted.resolve(true);
  await settle();
  expect(state().matches({ leading: "settled" })).toBe(true);
});

test("a pool that cannot move stays, and what waited goes on", async () => {
  const { did, state, tab } = createTab({
    releasePool: async () => await Promise.resolve(false),
    shown: false,
  });
  tab.send({ takeover: false, type: "granted" });
  await settle();
  tab.send(SEEN_B);
  await settle();
  expect(did).toContain("stay");
  expect(did).not.toContain("resign");
  expect(state().matches({ leading: "settled" })).toBe(true);
});

test("a word from a tab that does not lead changes nothing", () => {
  const { did, state, tab } = createTab();
  tab.send(LEAD_A);
  tab.send(LEAD_A);
  tab.send({ tab: "b", type: "resign" });
  expect(state().matches("following")).toBe(true);
  expect(did).toEqual(["move to leader"]);
});

test("a tab whose worker did not load passes the lock on and does not queue", async () => {
  const { did, pass, state, tab } = createTab();
  tab.send(LEAD_A);
  tab.send({ type: "workerFailed" });
  tab.send({ takeover: true, type: "granted" });
  await pass(HANDOVER_SETTLE_MS);

  expect(state().matches("following")).toBe(true);
  expect(did).toEqual(["move to leader", "let go"]);
});

test("a tab that keeps its own databases passes the lock on", () => {
  const { did, state, tab } = createTab();
  tab.send({ shared: false, tab: "a", type: "lead" });
  tab.send({ takeover: true, type: "granted" });
  expect(state().matches("alone")).toBe(true);
  expect(did).toEqual(["move to worker", "let go"]);
});

test("a tab that gets in line while the leader looks is seen", async () => {
  const answers: ((wanted: boolean) => void)[] = [];
  const { state, tab } = createTab({
    lockWanted: async () => {
      const { promise, resolve } = Promise.withResolvers<boolean>();
      answers.push(resolve);
      return await promise;
    },
    shown: false,
  });
  tab.send({ takeover: false, type: "granted" });
  await settle();
  tab.send(SEEN_B);
  await settle();
  expect(state().matches({ leading: "checking" })).toBe(true);

  // The other tab got in line after the first question was asked.
  tab.send(SEEN_B);
  await settle();
  expect(answers).toHaveLength(2);
  answers[0]?.(false);
  await settle();
  answers[1]?.(true);
  await settle();
  expect(state().matches("leading")).toBe(false);
});
