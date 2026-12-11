import { createLocalStorage } from "@ui-sdk/core";
import { create } from "zustand";

import { STORAGE_KEYS } from "../../state/storage-keys";
import {
  DEFAULT_PREFERENCES,
  DEFAULT_THRESHOLDS,
  GROUP_MODES,
  normalizeThresholds,
  toggleIgnored,
} from "./logic";
import type { CheckPreferences, GroupMode, ThresholdKey } from "./logic";

export interface SanityState extends CheckPreferences {
  groupMode: GroupMode;
  /** Ignored issue ids per project id. */
  ignored: Record<string, string[]>;
}

const storage = createLocalStorage(STORAGE_KEYS.sanity);

const isRecord = (value: unknown): value is Record<string, unknown> =>
  typeof value === "object" && value !== null && !Array.isArray(value);

const ignoredOf = (stored: unknown): Record<string, string[]> => {
  const ignored: Record<string, string[]> = {};
  if (!isRecord(stored)) {
    return ignored;
  }
  for (const [projectId, ids] of Object.entries(stored)) {
    if (Array.isArray(ids)) {
      ignored[projectId] = ids.filter((id) => typeof id === "string");
    }
  }
  return ignored;
};

/**
 * Accepts whatever is in storage and falls back field by field. Earlier
 * versions kept the state inside `{ state, version }`.
 */
export const parseSanityState = (
  raw: string | null | undefined
): SanityState => {
  let parsed: unknown = null;
  try {
    parsed = JSON.parse(raw ?? "null");
  } catch {
    // Unreadable storage: use the defaults.
  }
  const outer = isRecord(parsed) ? parsed : {};
  const stored = isRecord(outer.state) ? outer.state : outer;
  const groupMode = GROUP_MODES.find((mode) => mode === stored.groupMode);
  return {
    groupMode: groupMode ?? "severity",
    ignored: ignoredOf(stored.ignored),
    includeDuplicates:
      typeof stored.includeDuplicates === "boolean"
        ? stored.includeDuplicates
        : DEFAULT_PREFERENCES.includeDuplicates,
    includeMissingSources:
      typeof stored.includeMissingSources === "boolean"
        ? stored.includeMissingSources
        : DEFAULT_PREFERENCES.includeMissingSources,
    thresholds:
      stored.thresholds === undefined
        ? DEFAULT_THRESHOLDS
        : normalizeThresholds(stored.thresholds),
  };
};

/** Check options and ignore marks, remembered in localStorage. */
export const useSanityStore = create<SanityState>(() =>
  parseSanityState(storage.get())
);

useSanityStore.subscribe((state) => {
  storage.set(JSON.stringify(state));
});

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

/** A deleted project takes its ignored issues along. */
export const forgetIgnoredIssues = (projectId: string): void => {
  const { ignored } = useSanityStore.getState();
  if (!(projectId in ignored)) {
    return;
  }
  const { [projectId]: _gone, ...rest } = ignored;
  useSanityStore.setState({ ignored: rest });
};
