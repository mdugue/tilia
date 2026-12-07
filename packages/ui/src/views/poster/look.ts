import { createLocalStorage } from "@ui-sdk/core";
import { useState } from "react";

import { useRoute } from "../../state/router";
import { FONT_NAMES, THEME_NAMES } from "./art";
import type { PosterFont, PosterTheme } from "./art";
import { POSTER_PALETTES } from "./colours";
import type { PosterPalette } from "./colours";
import { POSTER_KINDS, POSTER_PARTS } from "./layout";
import type { PosterKind, PosterPart } from "./layout";
import { SUN_COLOURINGS } from "./sun";
import type { SunColouring } from "./sun";

/** How a poster looks, kept for the next one on this device. */
export interface PosterLook {
  theme: PosterTheme;
  font: PosterFont;
  palette: PosterPalette;
  colouring: SunColouring;
  generations: number;
}

const DEFAULT_LOOK: PosterLook = {
  colouring: "origin",
  font: "classic",
  generations: 4,
  palette: "earth",
  theme: "parchment",
};

export const GENERATIONS = [3, 4, 5, 6, 7, 8, 10] as const;

const storage = createLocalStorage("urahn.posterLook");

const oneOf = <T extends string | number>(
  value: unknown,
  allowed: readonly T[],
  fallback: T
): T => allowed.find((item) => item === value) ?? fallback;

const read = (): PosterLook => {
  try {
    const raw: unknown = JSON.parse(storage.get() ?? "{}");
    const stored = typeof raw === "object" && raw !== null ? raw : {};
    const field = (key: keyof PosterLook): unknown => Reflect.get(stored, key);
    return {
      colouring: oneOf(
        field("colouring"),
        SUN_COLOURINGS,
        DEFAULT_LOOK.colouring
      ),
      font: oneOf(field("font"), FONT_NAMES, DEFAULT_LOOK.font),
      generations: oneOf(
        field("generations"),
        GENERATIONS,
        DEFAULT_LOOK.generations
      ),
      palette: oneOf(field("palette"), POSTER_PALETTES, DEFAULT_LOOK.palette),
      theme: oneOf(field("theme"), THEME_NAMES, DEFAULT_LOOK.theme),
    };
  } catch {
    return DEFAULT_LOOK;
  }
};

/** The look of the poster, as it was left last time. */
export const usePosterLook = (): [
  PosterLook,
  (change: Partial<PosterLook>) => void,
] => {
  const [look, setLook] = useState(read);
  const change = (next: Partial<PosterLook>): void => {
    setLook((before) => {
      const merged = { ...before, ...next };
      storage.set(JSON.stringify(merged));
      return merged;
    });
  };
  return [look, change];
};

/** What the address asks the poster to show, as far as it can be shown. */
export const usePosterRoute = (): { kind: PosterKind; part: PosterPart } => {
  const route = useRoute();
  const poster = route.view === "poster" ? route : null;
  const kind = oneOf(poster?.kind, POSTER_KINDS, "tree");
  const parts = POSTER_PARTS[kind];
  return { kind, part: oneOf(poster?.part, parts, parts[0] ?? "ancestors") };
};
