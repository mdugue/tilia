import { createLocalStorage, createPreference } from "@ui-sdk/core";

import { STORAGE_KEYS } from "./storage-keys";

/** `system` follows the OS; the attribute drives `color-scheme` in CSS. */
export const themePreference = createPreference({
  attribute: "data-theme",
  defaultValue: "system",
  global: true,
  storage: createLocalStorage(STORAGE_KEYS.theme),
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
  storage: createLocalStorage(STORAGE_KEYS.maps),
  values: ["on", "off"],
});

/**
 * The welcome dialog: `first` until it has been closed once, then `seen`.
 * It can always be opened again (menu, palette, settings).
 */
export const welcomePreference = createPreference({
  attribute: "data-welcome",
  defaultValue: "first",
  global: true,
  storage: createLocalStorage(STORAGE_KEYS.welcome),
  values: ["first", "seen"],
});

/**
 * Error reports (`lib/error-reports.ts`): where the program failed, with
 * nothing from a family tree. `off` sends none.
 */
export const errorReportsPreference = createPreference({
  attribute: "data-error-reports",
  defaultValue: "on",
  global: true,
  storage: createLocalStorage(STORAGE_KEYS.errorReports),
  values: ["on", "off"],
});

/**
 * Shortcuts of a single key (`E`, `N`, `/`, "G then P"). They get in the way
 * of speech input and of anyone who presses keys by accident, so they can
 * be switched off (WCAG 2.1.4); those with Cmd/Ctrl stay.
 */
export const characterKeysPreference = createPreference({
  attribute: "data-character-keys",
  defaultValue: "on",
  global: true,
  storage: createLocalStorage(STORAGE_KEYS.characterKeys),
  values: ["on", "off"],
});

/**
 * What scrolling does on a tree's canvas. `auto` tells a mouse wheel
 * (zooms) from two fingers on a trackpad (pan) by its events; `zoom` and
 * `pan` are for a device it misreads, such as a Magic Mouse, which moves
 * like a trackpad. A pinch and Ctrl / ⌘ with scrolling zoom always.
 */
export const canvasScrollPreference = createPreference({
  attribute: "data-canvas-scroll",
  defaultValue: "auto",
  global: true,
  storage: createLocalStorage(STORAGE_KEYS.canvasScroll),
  values: ["auto", "zoom", "pan"],
});

/**
 * Names written in another script ("孔德庸"): shown as entered, or in their
 * Latin form ("Kǒng Déyōng") wherever a name stands for a person. A setting
 * of this device, not of the tree; the person's page shows both.
 */
export const nameScriptPreference = createPreference({
  attribute: "data-name-script",
  defaultValue: "as-entered",
  global: true,
  storage: createLocalStorage(STORAGE_KEYS.nameScript),
  values: ["as-entered", "latin"],
});

/**
 * What the colour of a person says where the family is shown as dots, faces
 * and bars (`views/family/tints.ts`): their sex, or their surname.
 */
export const personTintPreference = createPreference({
  attribute: "data-person-tint",
  defaultValue: "sex",
  global: true,
  storage: createLocalStorage(STORAGE_KEYS.personTint),
  values: ["sex", "surname"],
});

/**
 * The names beside a picture of the family: `auto` shows them where the
 * window has the room, until somebody opens or closes them.
 */
export const namesPreference = createPreference({
  attribute: "data-names",
  defaultValue: "auto",
  global: true,
  storage: createLocalStorage(STORAGE_KEYS.names),
  values: ["auto", "open", "closed"],
});
