import { invoke } from "@tauri-apps/api/core";

import { platformOf } from "./platform";
import type { Platform } from "./platform";

const HEX_COLOR = /^#[0-9a-f]{6}$/u;

/** The value for `--tilia-system-accent`, or `null` when it is not a colour. */
export const accentValue = (value: unknown): string | null =>
  typeof value === "string" && HEX_COLOR.test(value) ? value : null;

/** macOS 26 reports itself as 16 to apps built against an older SDK. */
const FIRST_GLASS_MACOS = 16;
const WINDOWS_11 = 11;

/**
 * The system generation the stylesheet knows: "26" (Liquid Glass) or "15"
 * on macOS, "11" or "10" on Windows. Their corner radii differ.
 */
export const osGeneration = (
  platform: Platform,
  version: unknown
): string | null => {
  if (typeof version !== "number") {
    return null;
  }
  if (platform === "macos") {
    return version >= FIRST_GLASS_MACOS ? "26" : "15";
  }
  if (platform === "windows") {
    return version >= WINDOWS_11 ? "11" : "10";
  }
  return null;
};

interface SystemLook {
  accent?: unknown;
  reduceTransparency?: unknown;
  osVersion?: unknown;
}

const readLook = async (): Promise<SystemLook> => {
  try {
    return await invoke<SystemLook>("system_look");
  } catch {
    return {};
  }
};

/**
 * Hands the system's look to the UI as attributes on `<html>`: the accent
 * colour, the system generation and whether translucency is switched off.
 * The stylesheet does the rest.
 */
export const syncSystemLook = async (): Promise<void> => {
  const root = document.documentElement;
  const look = await readLook();
  const accent = accentValue(look.accent);
  if (accent) {
    root.style.setProperty("--tilia-system-accent", accent);
  } else {
    root.style.removeProperty("--tilia-system-accent");
  }
  root.toggleAttribute("data-system-accent", accent !== null);
  root.toggleAttribute(
    "data-reduce-transparency",
    look.reduceTransparency === true
  );
  const generation = osGeneration(
    platformOf(navigator.userAgent),
    look.osVersion
  );
  if (generation) {
    root.dataset.osVersion = generation;
  } else {
    delete root.dataset.osVersion;
  }
};
