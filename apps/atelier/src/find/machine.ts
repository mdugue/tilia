import { createActor, createAsyncLogic, setup, types } from "xstate";

// One search for relatives, as a state machine (ADR 018, Atelier ADR 001).
//
//   idle ──start──▶ searching ──▶ found
//     ▲                │  ╲─────▶ failed
//     └─────stop───────┘
//
// "found" and "failed" can start again. Leaving "searching" ends the request.
import { ResearchRefusedError } from "../research/refusal";
import type { ResearchRefusal } from "../research/refusal";
import type {
  ResearchAdapter,
  ResearchBrief,
  ResearchResult,
  ResearchStep,
} from "../research/types";

export interface ResearchAsk {
  brief: ResearchBrief;
  key: string;
  /** The persons of the tree behind `brief.relatives`, in the same order. */
  relativeIds: readonly string[];
}

export interface FindContext {
  ask: ResearchAsk | null;
  /** Why the last search was turned away, where the user can mend it. */
  refusal: ResearchRefusal | null;
  /** What the last search brought back. */
  result: ResearchResult;
  steps: readonly ResearchStep[];
}

const NOTHING: ResearchResult = { matches: [], notices: [], unreachable: [] };

const start = ({ event }: { event: { ask: ResearchAsk } }) => ({
  context: { ask: event.ask, refusal: null, result: NOTHING, steps: [] },
  target: "searching",
});

const createFindMachine = (
  { findRelatives }: ResearchAdapter,
  onStep: (step: ResearchStep) => void
) =>
  setup({
    actors: {
      find: createAsyncLogic({
        run: async ({
          input,
          signal,
        }: {
          input: ResearchAsk;
          signal: AbortSignal;
        }) =>
          await findRelatives(input.brief, {
            key: input.key,
            onStep: (step) => {
              // What a search that was ended still says is about no other.
              if (!signal.aborted) {
                onStep(step);
              }
            },
            signal,
          }),
      }),
    },
    schemas: {
      context: types<FindContext>(),
      events: {
        start: types<{ ask: ResearchAsk }>(),
        step: types<{ step: ResearchStep }>(),
        stop: types<object>(),
      },
    },
  }).createMachine({
    context: { ask: null, refusal: null, result: NOTHING, steps: [] },
    initial: "idle",
    states: {
      failed: { on: { start } },
      found: { on: { start } },
      idle: { on: { start } },
      searching: {
        invoke: {
          input: ({ context }) => {
            if (!context.ask) {
              throw new Error("A search needs a brief and a key.");
            }
            return context.ask;
          },
          onDone: ({ event }) => ({
            context: { result: event.output },
            target: "found",
          }),
          onError: ({ event }) => ({
            context: {
              refusal:
                event.error instanceof ResearchRefusedError
                  ? event.error.refusal
                  : null,
            },
            target: "failed",
          }),
          src: "find",
        },
        on: {
          step: ({ context, event }) => ({
            context: { steps: [...context.steps, event.step] },
          }),
          stop: () => ({ target: "idle" }),
        },
      },
    },
  });

export const createFind = (adapter: ResearchAdapter) => {
  const find = createActor(
    createFindMachine(adapter, (step) => {
      find.send({ step, type: "step" });
    })
  );
  find.start();
  return find;
};
export type Find = ReturnType<typeof createFind>;
