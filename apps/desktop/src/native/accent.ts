import { invoke } from "@tauri-apps/api/core";

const HEX_COLOR = /^#[0-9a-f]{6}$/u;

/** The value for `--tilia-system-accent`, or `null` when it is not a colour. */
export const accentValue = (value: unknown): string | null =>
  typeof value === "string" && HEX_COLOR.test(value) ? value : null;

/**
 * Hands the system accent colour to the UI. The stylesheet derives the
 * app's accent from it, readable on light and on dark.
 */
export const syncSystemAccent = async (): Promise<void> => {
  const root = document.documentElement;
  try {
    const accent = accentValue(await invoke("system_accent"));
    if (accent) {
      root.style.setProperty("--tilia-system-accent", accent);
      root.dataset.systemAccent = "";
      return;
    }
  } catch {
    // No accent to read: the app keeps its own.
  }
  root.style.removeProperty("--tilia-system-accent");
  delete root.dataset.systemAccent;
};
