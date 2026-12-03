import type { ProjectWriteProblem } from "@tilia/core";
import { toast } from "@ui-sdk/react/toast";
import { create } from "zustand";

import { i18n } from "../i18n";
import { reportFailure } from "../lib/run";
import { useApp } from "./app";

interface WriteState {
  /** What keeps the open project from reaching the place it is kept. */
  problem: ProjectWriteProblem | null;
}

/**
 * Whether the open project's stored changes reach its folder. Only a
 * folder picked in the browser can fall behind (`OpenProject.writes`).
 */
export const useProjectWrites = create<WriteState>(() => ({ problem: null }));

/** Asks for access again where needed, then writes what is waiting. */
export const retryProjectWrites = async (): Promise<void> => {
  await useApp.getState().project?.writes?.retry();
};

const retryFromToast = async (): Promise<void> => {
  try {
    await retryProjectWrites();
  } catch (error) {
    reportFailure(error);
  }
};

/**
 * Said once, when it begins: until the folder can be written again, new
 * changes live in this tab only. The status in the sidebar keeps saying it.
 */
const announce = (problem: ProjectWriteProblem): void => {
  toast.error(i18n.t(`transfer:folder.problem.${problem}.line`), {
    action: {
      label: i18n.t(`transfer:folder.problem.${problem}.action`),
      onAction: () => {
        void retryFromToast();
      },
    },
    description: i18n.t(`transfer:folder.problem.${problem}.text`),
  });
};

/** Follows the writes of whichever project is open. Returns what ends it. */
export const watchProjectWrites = (): (() => void) => {
  let unwatch: (() => void) | undefined;
  const follow = (): void => {
    unwatch?.();
    useProjectWrites.setState({ problem: null });
    unwatch = useApp.getState().project?.writes?.watch((problem) => {
      const before = useProjectWrites.getState().problem;
      useProjectWrites.setState({ problem });
      if (problem && before === null) {
        announce(problem);
      }
    });
  };
  const stop = useApp.subscribe((state, previous) => {
    if (state.project !== previous.project) {
      follow();
    }
  });
  follow();
  return () => {
    stop();
    unwatch?.();
  };
};
