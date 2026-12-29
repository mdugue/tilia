import { afterEach, beforeEach, describe, expect, test } from "bun:test";

import type {
  CheckMenuItemOptions,
  SubmenuOptions,
} from "@tauri-apps/api/menu";
import { mockIPC } from "@tauri-apps/api/mocks";
import type { ShellState } from "@urahn/ui";

import { buildMenuSpec, menuText, syncMenu } from "../menu";

const STATE: ShellState = {
  commands: [],
  hasProject: true,
  locale: "de",
  projectName: "Meier",
  recent: [],
  theme: "system",
  views: ["overview", "family", "places", "settings"],
  windowTitle: "Meier",
};

const recentOf = (state: ShellState) => {
  const [file] = buildMenuSpec(state, "windows");
  // The one submenu of "Datei".
  return file?.items?.find((item) => "items" in item);
};

describe("Zuletzt geöffnet", () => {
  test("lists the other projects, each opened by its id", () => {
    const menu = recentOf({
      ...STATE,
      recent: [{ id: "C:\\Stammbaum\\Wolf.urahn", name: "Wolf" }],
    });
    expect(menu).toMatchObject({
      enabled: true,
      items: [{ id: "project:C:\\Stammbaum\\Wolf.urahn", text: "Wolf" }],
    });
  });

  test("is greyed out without another project", () => {
    expect(recentOf(STATE)).toMatchObject({ enabled: false, items: [] });
  });

  test("keeps an ampersand in a name outside macOS", () => {
    expect(menuText("Meier & Schulz", "windows")).toBe("Meier && Schulz");
    expect(menuText("Meier & Schulz", "macos")).toBe("Meier & Schulz");
  });
});

const isSubmenu = (item: unknown): item is SubmenuOptions =>
  typeof item === "object" && item !== null && "items" in item;

const isActive = (item: unknown): item is CheckMenuItemOptions =>
  typeof item === "object" &&
  item !== null &&
  "checked" in item &&
  item.checked === true;

/** The first entry with a check mark: the appearance in use. */
const activeChoice = (): CheckMenuItemOptions | undefined =>
  buildMenuSpec(STATE, "macos")
    .flatMap((menu) => menu.items ?? [])
    .filter(isSubmenu)
    .flatMap((submenu) => submenu.items ?? [])
    .find(isActive);

describe("Erscheinungsbild", () => {
  let built = 0;

  beforeEach(() => {
    built = 0;
    Object.assign(globalThis, { window: globalThis });
    mockIPC((command) => {
      if (command === "plugin:menu|new") {
        built += 1;
        return [built, `menu-${built}`];
      }
      return null;
    });
  });

  afterEach(() => {
    Reflect.deleteProperty(globalThis, "window");
    Reflect.deleteProperty(globalThis, "__TAURI_INTERNALS__");
    Reflect.deleteProperty(globalThis, "__TAURI_EVENT_PLUGIN_INTERNALS__");
  });

  test("keeps its check mark when the active choice is pressed", async () => {
    syncMenu();
    await Bun.sleep(0);
    expect(built).toBe(1);
    // Nothing has changed, so nothing is built.
    syncMenu();
    await Bun.sleep(0);
    expect(built).toBe(1);

    const active = activeChoice();
    expect(active?.id).toBe("theme:system");
    // The system has flipped the mark by now; a new menu carries it again.
    active?.action?.("theme:system");
    await Bun.sleep(0);
    expect(built).toBe(2);
  });
});
