import { create } from "zustand";
import { persist } from "zustand/middleware";

import type { TreeMode } from "../../state/router";

/** The ancestor charts among the tree page's variants. */
export type ChartMode = Exclude<TreeMode, "graph">;

export const FAN_GENERATIONS = { max: 8, min: 3 } as const;
export const PEDIGREE_GENERATIONS = { max: 6, min: 4 } as const;
export const DEFAULT_GENERATIONS = 5;
export const MOBILE_GENERATIONS = 4;

interface FanSettings {
  /** `null` = the default for the device. */
  generations: number | null;
}

/** Chart preferences, remembered across sessions. */
export const useFanSettings = create<FanSettings>()(
  persist(
    (): FanSettings => ({
      generations: null,
    }),
    { name: "tilia.fan" }
  )
);

/** Generations offered for a mode; the list shows what the fan shows. */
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
