// One search for relatives, as a state machine (ADR 018, ADR 019).
//
//   idle ──start──▶ searching ──▶ found
//     ▲                │  ╲─────▶ failed
//     └─────stop───────┘
//
// "found" and "failed" can start again. Leaving "searching" ends the request.
import type {
  ResearchAdapter,
  ResearchBrief,
  ResearchMatch,
  ResearchStep,
} from "@urahn/core";
import { createActor, createAsyncLogic, setup, types } from "xstate";

export interface FindContext {
  brief: ResearchBrief | null;
  matches: readonly ResearchMatch[];
  steps: readonly ResearchStep[];
}

const start = ({ event }: { event: { brief: ResearchBrief } }) => ({
  context: { brief: event.brief, matches: [], steps: [] },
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
          input: { brief: ResearchBrief };
          signal: AbortSignal;
        }) =>
          await findRelatives(input.brief, {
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
        start: types<{ brief: ResearchBrief }>(),
        step: types<{ step: ResearchStep }>(),
        stop: types<object>(),
      },
    },
  }).createMachine({
    context: { brief: null, matches: [], steps: [] },
    initial: "idle",
    states: {
      failed: { on: { start } },
      found: { on: { start } },
      idle: { on: { start } },
      searching: {
        invoke: {
          input: ({ context }) => {
            if (!context.brief) {
              throw new Error("A search needs a brief.");
            }
            return { brief: context.brief };
          },
          onDone: ({ event }) => ({
            context: { matches: event.output },
            target: "found",
          }),
          onError: () => ({ target: "failed" }),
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
