import type { Locale } from "../locale";

export type KinLocale = Locale;

export interface LineageOptions {
  maxGenerations?: number;
  /** Follow only `biological` / `unknown` parent links. */
  biologicalOnly?: boolean;
}

export interface ImplexGeneration {
  generation: number;
  /** 2^generation ancestor slots. */
  possible: number;
  /** Filled slots. */
  known: number;
  /** Different persons among the filled slots. */
  distinct: number;
}
