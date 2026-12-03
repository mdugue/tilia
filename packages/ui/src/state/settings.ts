import { createLocalStorage, createPreference } from "@ui-sdk/core";

/** `system` follows the OS; the attribute drives `color-scheme` in CSS. */
export const themePreference = createPreference({
  attribute: "data-theme",
  defaultValue: "system",
  global: true,
  storage: createLocalStorage("tilia.theme"),
  values: ["system", "light", "dark"],
});

export type ThemeChoice = "system" | "light" | "dark";

/**
 * Maps load their tiles from the network (OpenFreeMap). `off` keeps the app
 * from making those requests at all.
 */
export const mapsPreference = createPreference({
  attribute: "data-maps",
  defaultValue: "on",
  global: true,
  storage: createLocalStorage("tilia.maps"),
  values: ["on", "off"],
});

/**
 * The welcome screen: `first` until it has been dismissed once, then
 * `always` (show on every start) or `never`, as chosen on the screen.
 */
export const welcomePreference = createPreference({
  attribute: "data-welcome",
  defaultValue: "first",
  global: true,
  storage: createLocalStorage("tilia.welcome"),
  values: ["first", "always", "never"],
});

/**
 * Error reports (`lib/error-reports.ts`): where the program failed, with
 * nothing from a family tree. `off` sends none.
 */
export const errorReportsPreference = createPreference({
  attribute: "data-error-reports",
  defaultValue: "on",
  global: true,
  storage: createLocalStorage("urahn.error-reports"),
  values: ["on", "off"],
});
