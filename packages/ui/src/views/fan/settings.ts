import { create } from "zustand";
import { persist } from "zustand/middleware";

import type { OpeningAngle } from "./layout";

export type ChartMode = "fan" | "pedigree" | "list";

export const CHART_MODES: readonly ChartMode[] = ["fan", "pedigree", "list"];
export const OPENING_ANGLES: readonly OpeningAngle[] = [180, 240, 300, 360];
export const FAN_GENERATIONS = { max: 8, min: 3 } as const;
export const PEDIGREE_GENERATIONS = { max: 6, min: 4 } as const;
export const DEFAULT_GENERATIONS = 5;
export const MOBILE_GENERATIONS = 4;

interface FanSettings {
  mode: ChartMode;
  /** `null` = the default for the device. */
  generations: number | null;
  openingAngle: OpeningAngle;
  /** Export with a white background, whatever the theme. */
  printLight: boolean;
}

/** Chart preferences, remembered across sessions. */
export const useFanSettings = create<FanSettings>()(
  persist(
    (): FanSettings => ({
      generations: null,
      mode: "fan",
      openingAngle: 240,
      printLight: false,
    }),
    { name: "tilia.fan" }
  )
);

export const isChartMode = (value: unknown): value is ChartMode =>
  CHART_MODES.some((mode) => mode === value);

export const toOpeningAngle = (value: unknown): OpeningAngle | null =>
  OPENING_ANGLES.find((angle) => String(angle) === String(value)) ?? null;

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
