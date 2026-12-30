import { expect, test } from "bun:test";

import { ResearchRefusedError } from "../../research/refusal";
import type {
  ResearchAdapter,
  ResearchBrief,
  ResearchResult,
  ResearchStep,
} from "../../research/types";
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
const ASK = { brief: BRIEF, key: "own-key", relativeIds: [] };
const NOTHING: ResearchResult = { matches: [], notices: [], unreachable: [] };
const REVIEW: ResearchStep = { kind: "review" };

/** A search that waits until the test lets it end. */
const createSearch = () => {
  const calls: {
    signal: AbortSignal;
    say: (step: ResearchStep) => void;
    end: (result: ResearchResult | Error) => void;
  }[] = [];
  const adapter: ResearchAdapter = {
    findRelatives: async (_brief, { onStep, signal }) =>
      // oxlint-disable-next-line promise/avoid-new -- the test says when it ends
      await new Promise((resolve, reject) => {
        const end = (result: ResearchResult | Error) => {
          if (result instanceof Error) {
            reject(result);
          } else {
            resolve(result);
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
  find.send({ ask: ASK, type: "start" });
  calls[0]?.say(REVIEW);
  expect(find.getSnapshot().value).toBe("searching");
  expect(find.getSnapshot().context.steps).toEqual([REVIEW]);
  calls[0]?.end(NOTHING);
  await settle();
  expect(find.getSnapshot().value).toBe("found");
});

test("a search that is stopped is ended and says nothing more", async () => {
  const { calls, find } = createSearch();
  find.send({ ask: ASK, type: "start" });
  find.send({ type: "stop" });
  expect(calls[0]?.signal.aborted).toBe(true);
  find.send({ ask: ASK, type: "start" });
  calls[0]?.say(REVIEW);
  calls[0]?.end(NOTHING);
  await settle();
  expect(find.getSnapshot().value).toBe("searching");
  expect(find.getSnapshot().context.steps).toEqual([]);
});

test("a failure can be followed by another try", async () => {
  const { calls, find } = createSearch();
  find.send({ ask: ASK, type: "start" });
  calls[0]?.end(new Error("gone"));
  await settle();
  expect(find.getSnapshot().value).toBe("failed");
  find.send({ ask: ASK, type: "start" });
  expect(calls).toHaveLength(2);
});

test("a key that is turned away is told apart from other failures", async () => {
  const { calls, find } = createSearch();
  find.send({ ask: ASK, type: "start" });
  calls[0]?.end(new ResearchRefusedError("key"));
  await settle();
  expect(find.getSnapshot().value).toBe("failed");
  expect(find.getSnapshot().context.refusal).toBe("key");
  find.send({ ask: ASK, type: "start" });
  expect(find.getSnapshot().context.refusal).toBeNull();
});
