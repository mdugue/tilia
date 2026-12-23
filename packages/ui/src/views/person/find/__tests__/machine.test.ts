import { expect, test } from "bun:test";

import type {
  ResearchAdapter,
  ResearchBrief,
  ResearchMatch,
  ResearchStep,
} from "@urahn/core";

import { createFind } from "../machine";

const fact = { date: null, place: null };
const BRIEF: ResearchBrief = {
  language: "de",
  person: {
    birth: fact,
    death: fact,
    given: "Johann",
    sex: "M",
    surname: "Meier",
  },
  relatives: [],
};
const REVIEW: ResearchStep = { kind: "review" };

/** A search that waits until the test lets it end. */
const createSearch = () => {
  const calls: {
    signal: AbortSignal;
    say: (step: ResearchStep) => void;
    end: (matches: ResearchMatch[] | Error) => void;
  }[] = [];
  const adapter: ResearchAdapter = {
    findRelatives: async (_brief, { onStep, signal }) =>
      // oxlint-disable-next-line promise/avoid-new -- the test says when it ends
      await new Promise((resolve, reject) => {
        const end = (matches: ResearchMatch[] | Error) => {
          if (matches instanceof Error) {
            reject(matches);
          } else {
            resolve(matches);
          }
        };
        calls.push({ end, say: onStep, signal });
      }),
  };
  return { calls, find: createFind(adapter) };
};

const settle = async (): Promise<void> => {
  await Bun.sleep(0);
};

test("steps come in while it searches, then what was found", async () => {
  const { calls, find } = createSearch();
  find.send({ brief: BRIEF, type: "start" });
  calls[0]?.say(REVIEW);
  expect(find.getSnapshot().value).toBe("searching");
  expect(find.getSnapshot().context.steps).toEqual([REVIEW]);
  calls[0]?.end([]);
  await settle();
  expect(find.getSnapshot().value).toBe("found");
});

test("a search that is stopped is ended and says nothing more", async () => {
  const { calls, find } = createSearch();
  find.send({ brief: BRIEF, type: "start" });
  find.send({ type: "stop" });
  expect(calls[0]?.signal.aborted).toBe(true);
  find.send({ brief: BRIEF, type: "start" });
  calls[0]?.say(REVIEW);
  calls[0]?.end([]);
  await settle();
  expect(find.getSnapshot().value).toBe("searching");
  expect(find.getSnapshot().context.steps).toEqual([]);
});

test("a failure can be followed by another try", async () => {
  const { calls, find } = createSearch();
  find.send({ brief: BRIEF, type: "start" });
  calls[0]?.end(new Error("gone"));
  await settle();
  expect(find.getSnapshot().value).toBe("failed");
  find.send({ brief: BRIEF, type: "start" });
  expect(calls).toHaveLength(2);
});
