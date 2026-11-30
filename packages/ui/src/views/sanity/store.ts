import { create } from "zustand";
import { persist } from "zustand/middleware";

import {
  DEFAULT_PREFERENCES,
  DEFAULT_THRESHOLDS,
  toggleIgnored,
} from "./logic";
import type { CheckPreferences, GroupMode, ThresholdKey } from "./logic";

interface SanityState extends CheckPreferences {
  groupMode: GroupMode;
  /** Ignored issue ids per project id. */
  ignored: Record<string, string[]>;
}

/** Check options and ignore marks, remembered in localStorage. */
export const useSanityStore = create<SanityState>()(
  persist(
    (): SanityState => ({
      ...DEFAULT_PREFERENCES,
      groupMode: "severity",
      ignored: {},
    }),
    { name: "tilia.sanity" }
  )
);

export const setThreshold = (key: ThresholdKey, value: number): void => {
  useSanityStore.setState((state) => ({
    thresholds: { ...state.thresholds, [key]: value },
  }));
};

export const resetThresholds = (): void => {
  useSanityStore.setState({ thresholds: DEFAULT_THRESHOLDS });
};

export const toggleIssueIgnored = (
  projectId: string,
  issueId: string
): void => {
  useSanityStore.setState((state) => ({
    ignored: {
      ...state.ignored,
      [projectId]: toggleIgnored(state.ignored[projectId] ?? [], issueId),
    },
  }));
};
