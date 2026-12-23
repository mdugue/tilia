// One search for relatives, as a state machine (ADR 018, ADR 019).
//
//   idle ──start──▶ searching ──▶ found
//     ▲                │  ╲─────▶ failed
//     └─────stop───────┘
//
// "found" and "failed" can start again. Leaving "searching" ends the request.
import { ResearchRefusedError } from "@urahn/core";
import type {
  ResearchAdapter,
  ResearchBrief,
  ResearchMatch,
  ResearchRefusal,
  ResearchStep,
} from "@urahn/core";
import { createActor, createAsyncLogic, setup, types } from "xstate";

export interface ResearchAsk {
  brief: ResearchBrief;
  key: string;
}

export interface FindContext {
  ask: ResearchAsk | null;
  matches: readonly ResearchMatch[];
  /** Why the last search was turned away, where the user can mend it. */
  refusal: ResearchRefusal | null;
  steps: readonly ResearchStep[];
}

const start = ({ event }: { event: { ask: ResearchAsk } }) => ({
  context: { ask: event.ask, matches: [], refusal: null, steps: [] },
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
    context: { ask: null, matches: [], refusal: null, steps: [] },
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
            context: { matches: event.output },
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
