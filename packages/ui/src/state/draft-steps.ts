import { useCallback, useId, useLayoutEffect, useRef } from "react";
import { create } from "zustand";

/**
 * The steps of the open draft, for Cmd/Ctrl+Z on an edit page: every
 * action that joins the draft and every change to a field is one step,
 * undone newest first and redone in the order it was undone. Typing into
 * one field is one step until something else happens.
 */
export interface DraftStep {
  /** Steps with the same key that follow each other become one. */
  key: string | null;
  undo: () => void;
  redo: () => void;
}

interface StepCounts {
  /** Steps that can be undone. */
  back: number;
  /** Undone steps that can be redone. */
  forward: number;
}

export const useDraftSteps = create<StepCounts>(() => ({
  back: 0,
  forward: 0,
}));

let back: DraftStep[] = [];
let forward: DraftStep[] = [];
/** Whether the next step with the same key joins the last one. */
let joinable = false;

const publish = (): void => {
  useDraftSteps.setState({ back: back.length, forward: forward.length });
};

/** Takes a step of the draft; whatever could be redone is gone. */
export const recordStep = (step: DraftStep): void => {
  const last = back.at(-1);
  if (joinable && last && step.key !== null && last.key === step.key) {
    last.redo = step.redo;
  } else {
    back.push(step);
  }
  joinable = step.key !== null;
  forward = [];
  publish();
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
  publish();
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
  publish();
  return true;
};

/** Forgets every step, when a draft opens, is saved or ends. */
export const forgetSteps = (): void => {
  back = [];
  forward = [];
  joinable = false;
  publish();
};

/**
 * The state of an edit page's fields with every change as a step of the
 * draft: `change(name, derive)` sets it and records how to go back, so
 * Cmd/Ctrl+Z on the page restores what the fields held before. `name`
 * says which field changed, so typing on in it stays one step.
 */
export const useSteppedChange = <State>(
  state: State,
  set: (next: State) => void
): ((name: string, derive: (current: State) => State) => void) => {
  const scope = useId();
  const latest = useRef(state);
  useLayoutEffect(() => {
    latest.current = state;
  });
  const setLatest = useRef(set);
  useLayoutEffect(() => {
    setLatest.current = set;
  });
  return useCallback(
    (name: string, derive: (current: State) => State) => {
      const before = latest.current;
      const after = derive(before);
      latest.current = after;
      setLatest.current(after);
      recordStep({
        key: `${scope}:${name}`,
        redo: () => {
          setLatest.current(after);
        },
        undo: () => {
          setLatest.current(before);
        },
      });
    },
    [scope]
  );
};
