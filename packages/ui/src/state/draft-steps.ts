import { useCallback, useId, useLayoutEffect, useRef } from "react";

/**
 * The steps of the open draft, for Cmd/Ctrl+Z on an edit page: every
 * action that joins the draft and every change to a field is one step,
 * undone newest first and redone in the order it was undone. Typing into
 * one field is one step until something else happens.
 */
export interface DraftStep<State = unknown> {
  /** Steps with the same key that follow each other become one. */
  key: string | null;
  undo: () => void;
  redo: () => void;
  /** What the page held before the step and after it. */
  states: { before: State; after: State };
}

const plain = (_key: string, value: unknown): unknown => {
  if (value instanceof Map || value instanceof Set) {
    return [...value];
  }
  if (value && typeof value === "object" && !Array.isArray(value)) {
    // The same fields in another order are the same (a date read anew).
    return Object.fromEntries(
      Object.entries(value).toSorted(([a], [b]) => a.localeCompare(b))
    );
  }
  return value;
};

/** Two states of a page's fields, compared by content. */
export const sameState = (a: unknown, b: unknown): boolean =>
  JSON.stringify(a, plain) === JSON.stringify(b, plain);

let back: DraftStep[] = [];
let forward: DraftStep[] = [];
/** Whether the next step with the same key joins the last one. */
let joinable = false;

/** How many steps can be undone and redone. */
export const stepCounts = (): { back: number; forward: number } => ({
  back: back.length,
  forward: forward.length,
});

/** Takes a step of the draft; whatever could be redone is gone. */
export const recordStep = (step: DraftStep): void => {
  // A field set to what it held already (a choice picked again) is no step.
  if (step.key !== null && sameState(step.states.before, step.states.after)) {
    return;
  }
  const last = back.at(-1);
  if (joinable && last && step.key !== null && last.key === step.key) {
    last.redo = step.redo;
    last.states = { after: step.states.after, before: last.states.before };
    // Typed and taken back again: no step left.
    if (sameState(last.states.before, last.states.after)) {
      back.pop();
      joinable = false;
      forward = [];
      return;
    }
  } else {
    back.push(step);
  }
  joinable = step.key !== null;
  forward = [];
};

/** The step taken last, to add to what it did. */
export const lastStep = (): DraftStep | undefined => back.at(-1);

/** Undoes the newest step. False if there was none. */
export const stepBack = (): boolean => {
  const step = back.pop();
  if (!step) {
    return false;
  }
  step.undo();
  forward.push(step);
  joinable = false;
  return true;
};

/** Redoes the step undone last. False if there was none. */
export const stepForward = (): boolean => {
  const step = forward.pop();
  if (!step) {
    return false;
  }
  step.redo();
  back.push(step);
  joinable = false;
  return true;
};

/**
 * Runs `work`, whose steps (an action, then the fields it fills) are one
 * for the user: one Cmd/Ctrl+Z takes all of it back. `work` waits for
 * nothing but the draft; steps taken elsewhere meanwhile would join it.
 */
export const asOneStep = async (work: () => Promise<void>): Promise<void> => {
  const start = back.length;
  joinable = false;
  await work();
  const steps = back.splice(start);
  if (steps.length > 0) {
    back.push({
      key: null,
      redo: () => {
        for (const step of steps) {
          step.redo();
        }
      },
      states: {
        after: steps.map((step) => step.states.after),
        before: steps.map((step) => step.states.before),
      },
      undo: () => {
        for (const step of steps.toReversed()) {
          step.undo();
        }
      },
    });
  }
  joinable = false;
};

/** Forgets every step, when a draft opens, is saved or ends. */
export const forgetSteps = (): void => {
  back = [];
  forward = [];
  joinable = false;
};

/**
 * The state of an edit page's fields with every change as a step of the
 * draft: `change(name, derive)` sets it and records how to go back, so
 * Cmd/Ctrl+Z on the page restores what the fields held before. `name`
 * says which field changed, so typing on in it stays one step; `null`
 * for a change that never joins another.
 */
export const useSteppedChange = <State>(
  state: State,
  set: (next: State) => void
): ((name: string | null, derive: (current: State) => State) => void) => {
  const scope = useId();
  const latest = useRef({ set, state });
  useLayoutEffect(() => {
    latest.current = { set, state };
  });
  return useCallback(
    (name: string | null, derive: (current: State) => State) => {
      const before = latest.current.state;
      const after = derive(before);
      latest.current.state = after;
      latest.current.set(after);
      recordStep({
        key: name === null ? null : `${scope}:${name}`,
        states: { after, before },
        redo: () => {
          latest.current.set(after);
        },
        undo: () => {
          latest.current.set(before);
        },
      });
    },
    [scope]
  );
};
