import { createLocalStorage } from "@ui-sdk/core";
import { create } from "zustand";

import { currentRoute, navigate } from "../../state/router";
import type { TreeMode } from "../../state/router";
import { STORAGE_KEYS } from "../../state/storage-keys";

/** The ancestor charts among the tree page's variants. */
export type ChartMode = Exclude<TreeMode, "graph" | "circle">;

export const FAN_GENERATIONS = { max: 8, min: 3 } as const;
export const PEDIGREE_GENERATIONS = { max: 6, min: 4 } as const;
export const DEFAULT_GENERATIONS = 5;
export const MOBILE_GENERATIONS = 4;

export interface FanSettings {
  /** `null` = the default for the device. */
  generations: number | null;
}

const storage = createLocalStorage(STORAGE_KEYS.fan);

const isRecord = (value: unknown): value is Record<string, unknown> =>
  typeof value === "object" && value !== null && !Array.isArray(value);

/**
 * Accepts whatever is in storage and falls back to the default. Earlier
 * versions kept the settings inside `{ state, version }`.
 */
export const parseFanSettings = (
  raw: string | null | undefined
): FanSettings => {
  let parsed: unknown = null;
  try {
    parsed = JSON.parse(raw ?? "null");
  } catch {
    // Unreadable storage: use the default.
  }
  const outer = isRecord(parsed) ? parsed : {};
  const stored = isRecord(outer.state) ? outer.state : outer;
  const { generations } = stored;
  return {
    generations:
      typeof generations === "number" && Number.isFinite(generations)
        ? generations
        : null,
  };
};

/**
 * Chart preferences, remembered across sessions: the default for a chart
 * whose address names no generations.
 */
export const useFanSettings = create<FanSettings>(() =>
  parseFanSettings(storage.get())
);

useFanSettings.subscribe((state) => {
  storage.set(JSON.stringify(state));
});

/**
 * Like a switch of the graph, the generations are kept as the setting and
 * written into the address of the chart they were changed on, without a
 * step of their own in the history.
 */
export const setGenerations = (generations: number): void => {
  useFanSettings.setState({ generations });
  const route = currentRoute();
  if (route.view === "tree") {
    navigate({ ...route, generations }, { replace: true });
  }
};

/** Generations offered for a mode. */
export const generationRange = (
  mode: ChartMode
): { min: number; max: number } =>
  mode === "pedigree" ? PEDIGREE_GENERATIONS : FAN_GENERATIONS;

export const effectiveGenerations = (
  stored: number | null,
  mode: ChartMode,
  isMobile: boolean
): number => {
  const { min, max } = generationRange(mode);
  const wanted =
    stored ?? (isMobile ? MOBILE_GENERATIONS : DEFAULT_GENERATIONS);
  return Math.max(min, Math.min(max, Math.round(wanted)));
};
