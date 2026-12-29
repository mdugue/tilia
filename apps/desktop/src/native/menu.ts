import { Menu } from "@tauri-apps/api/menu";
import type {
  CheckMenuItemOptions,
  MenuItemOptions,
  PredefinedMenuItemOptions,
  SubmenuOptions,
} from "@tauri-apps/api/menu";
import {
  canLeavePage,
  getShellState,
  LOCALE_NAMES,
  LOCALES,
  RECORD_MENU,
  runShellCommand,
  shellAccelerator,
  shellCommandLabel,
  shellLabel,
  shellViewLabel,
} from "@urahn/ui";
import type { CommandId, ShellCommand, ShellState } from "@urahn/ui";

import tauriConfig from "../../src-tauri/tauri.conf.json";
import { quitWhenAllowed } from "./activity";
import { toggleFullscreen } from "./chrome";
import { hostPlatform } from "./platform";
import type { Platform } from "./platform";
import { checkForUpdate } from "./update";

type Entry =
  | CheckMenuItemOptions
  | MenuItemOptions
  | PredefinedMenuItemOptions
  | SubmenuOptions;

const SEPARATOR: PredefinedMenuItemOptions = { item: "Separator" };
const MAX_VIEW_SHORTCUT = 9;

const command = (
  id: ShellCommand,
  text: string,
  options: { accelerator?: string; enabled?: boolean } = {}
): MenuItemOptions => ({
  accelerator: options.accelerator,
  action: () => {
    runShellCommand(id);
  },
  enabled: options.enabled ?? true,
  id,
  text,
});

const REDO_KEYS: Record<Platform, string> = {
  linux: "Ctrl+Shift+Z",
  macos: "Cmd+Shift+Z",
  // What Windows programs use; the page also hears Ctrl+Shift+Z.
  windows: "Ctrl+Y",
};

/**
 * Cmd+Z / Shift+Cmd+Z do what the user expects in both worlds: they revert
 * or repeat typing while a text field has focus and has some left, and
 * step through the draft or the project's changes otherwise. The page
 * decides which (`stepWithKeys`), so the entry stays available in a field.
 */
const historyEntry = (
  kind: "undo" | "redo",
  platform: Platform
): MenuItemOptions => ({
  accelerator: kind === "undo" ? "CmdOrCtrl+Z" : REDO_KEYS[platform],
  action: () => {
    runShellCommand(kind);
  },
  id: kind,
  text: shellLabel(`edit.${kind}`),
});

const aboutItem = (): PredefinedMenuItemOptions => ({
  item: {
    About: {
      copyright: "© 2026 Urahn contributors",
      name: "Urahn",
      // The one place a release sets its number (docs/RELEASING.md).
      version: tauriConfig.version,
    },
  },
  text: shellLabel("app.about"),
});

/** Quit lets a page that is edited store first, which the predefined item cannot. */
const quitItem = (text: string, platform: Platform): MenuItemOptions => ({
  accelerator: shellAccelerator("desktop.quit", platform),
  action: () => {
    void quitWhenAllowed(canLeavePage);
  },
  id: "quit",
  text,
});

/** False in the app from the Microsoft Store, which updates it itself. */
let offerUpdates = true;

/** Always answers, also when there is nothing new (`update.ts`). */
const updateItems = (): MenuItemOptions[] =>
  offerUpdates
    ? [
        {
          action: () => {
            void checkForUpdate("asked");
          },
          id: "check-for-updates",
          text: shellLabel("app.checkForUpdates"),
        },
      ]
    : [];

const appMenu = (): SubmenuOptions => ({
  items: [
    aboutItem(),
    ...updateItems(),
    command("welcome", shellLabel("app.welcome")),
    SEPARATOR,
    command("view:settings", shellLabel("app.settings"), {
      accelerator: shellAccelerator("app.settings", "macos"),
    }),
    SEPARATOR,
    { item: "Services", text: shellLabel("app.services") },
    SEPARATOR,
    { item: "Hide", text: shellLabel("app.hide") },
    { item: "HideOthers", text: shellLabel("app.hideOthers") },
    { item: "ShowAll", text: shellLabel("app.showAll") },
    SEPARATOR,
    quitItem(shellLabel("app.quit"), "macos"),
  ],
  text: "Urahn",
});

/** Where macOS has the app menu, other systems end the File menu. */
const fileMenuEnd = (platform: Platform): Entry[] => [
  SEPARATOR,
  command("view:settings", shellLabel("app.settings"), {
    accelerator: shellAccelerator("app.settings", platform),
  }),
  SEPARATOR,
  quitItem(shellLabel("app.exit"), platform),
];

/**
 * A name as a menu shows it: outside macOS `&` marks the key of an entry
 * ("Meier & Schulz" would underline the S), so it is doubled.
 */
export const menuText = (name: string, platform: Platform): string =>
  platform === "macos" ? name : name.replaceAll("&", "&&");

/** The other projects, the one changed last first; greyed out without any. */
const recentMenu = (state: ShellState, platform: Platform): SubmenuOptions => ({
  enabled: state.recent.length > 0,
  items: state.recent.map((project) =>
    command(`project:${project.id}`, menuText(project.name, platform))
  ),
  text: shellLabel("file.recent"),
});

const fileMenu = (state: ShellState, platform: Platform): SubmenuOptions => ({
  items: [
    command("new-person", shellLabel("file.newPerson"), {
      accelerator: shellAccelerator("desktop.newPerson", platform),
      enabled: state.hasProject,
    }),
    SEPARATOR,
    command("new-project", shellLabel("file.newProject"), {
      accelerator: shellAccelerator("desktop.newProject", platform),
    }),
    command("open-file", shellLabel("file.open"), {
      accelerator: shellAccelerator("desktop.openFile", platform),
    }),
    recentMenu(state, platform),
    command("projects", shellLabel("file.projects"), {
      accelerator: shellAccelerator("desktop.projects", platform),
    }),
    SEPARATOR,
    command("rename", shellLabel("file.rename"), {
      enabled: state.hasProject,
    }),
    command("backup", shellLabel("file.backup"), {
      enabled: state.hasProject,
    }),
    command("duplicate", shellLabel("file.duplicate"), {
      enabled: state.hasProject,
    }),
    command("import-file", shellLabel("file.import"), {
      enabled: state.hasProject,
    }),
    command("transfer", shellLabel("file.export"), {
      accelerator: shellAccelerator("app.export", platform),
      enabled: state.hasProject,
    }),
    SEPARATOR,
    command("open-folder", shellLabel("file.openFolder")),
    command("create-folder", shellLabel("file.createFolder")),
    command("load-demo", shellLabel("file.loadDemo")),
    SEPARATOR,
    { item: "CloseWindow", text: shellLabel("file.closeWindow") },
    ...(platform === "macos" ? [] : fileMenuEnd(platform)),
  ],
  text: shellLabel(platform === "macos" ? "file.title" : "file.titleWindows"),
});

const editMenu = (platform: Platform): SubmenuOptions => ({
  items: [
    historyEntry("undo", platform),
    historyEntry("redo", platform),
    SEPARATOR,
    { item: "Cut", text: shellLabel("edit.cut") },
    { item: "Copy", text: shellLabel("edit.copy") },
    { item: "Paste", text: shellLabel("edit.paste") },
    { item: "SelectAll", text: shellLabel("edit.selectAll") },
  ],
  text: shellLabel("edit.title"),
});

/**
 * A menu entry with a native check mark for the active choice. The system
 * flips the mark on every press, so pressing the active one, which changes
 * nothing in the app, has to bring its mark back.
 */
const choice = (
  id: ShellCommand,
  text: string,
  checked: boolean
): CheckMenuItemOptions => ({
  action: () => {
    if (checked) {
      rebuildMenu();
      return;
    }
    runShellCommand(id);
  },
  checked,
  id,
  text,
});

const viewMenu = (state: ShellState, platform: Platform): SubmenuOptions => {
  const views: Entry[] = state.views
    .filter((view) => view !== "settings")
    .map((view, index) =>
      command(`view:${view}`, shellViewLabel(view), {
        accelerator:
          index < MAX_VIEW_SHORTCUT ? `CmdOrCtrl+${index + 1}` : undefined,
        enabled: state.hasProject,
      })
    );
  return {
    items: [
      command("palette", shellLabel("view.search"), {
        accelerator: shellAccelerator("app.palette", platform),
        enabled: state.hasProject,
      }),
      command("toggle-sidebar", shellLabel("view.sidebar"), {
        // Windows has no agreed shortcut; Ctrl+B works inside the page.
        accelerator: platform === "macos" ? "Ctrl+Cmd+S" : undefined,
        enabled: state.hasProject,
      }),
      SEPARATOR,
      ...views,
      SEPARATOR,
      {
        items: (["system", "light", "dark"] as const).map((theme) =>
          choice(
            `theme:${theme}`,
            shellLabel(`appearance.${theme}`),
            state.theme === theme
          )
        ),
        text: shellLabel("view.appearance"),
      },
      {
        items: LOCALES.map((locale) =>
          choice(
            `locale:${locale}`,
            LOCALE_NAMES[locale],
            state.locale === locale
          )
        ),
        text: shellLabel("view.language"),
      },
      SEPARATOR,
      ...(platform === "macos"
        ? [
            {
              item: "Fullscreen",
              text: shellLabel("view.fullscreen"),
            } as const,
          ]
        : [
            {
              accelerator: "F11",
              action: () => {
                void toggleFullscreen();
              },
              id: "fullscreen",
              text: shellLabel("view.fullscreen"),
            } satisfies MenuItemOptions,
          ]),
    ],
    text: shellLabel("view.title"),
  };
};

const goMenu = (state: ShellState, platform: Platform): SubmenuOptions => ({
  items: [
    command("back", shellLabel("go.back"), {
      accelerator: shellAccelerator("desktop.back", platform),
      enabled: state.hasProject,
    }),
    command("forward", shellLabel("go.forward"), {
      accelerator: shellAccelerator("desktop.forward", platform),
      enabled: state.hasProject,
    }),
    command("up", shellLabel("go.up"), {
      accelerator: shellAccelerator("desktop.up", platform),
      enabled: state.hasProject,
    }),
  ],
  text: shellLabel("go.title"),
});

/**
 * What the page of a record can do, as the keys on the page do it. The menu
 * gives only held keys (Cmd+E, Cmd+S): it hears them before the page, also
 * in a field, so Escape and the arrows stay with the page.
 */
const recordMenu = (state: ShellState, platform: Platform): SubmenuOptions => {
  const offered = new Set<CommandId>(state.commands);
  return {
    items: RECORD_MENU.map((id) =>
      id === "-"
        ? SEPARATOR
        : command(`command:${id}`, shellCommandLabel(id), {
            accelerator: shellAccelerator(id, platform),
            enabled: offered.has(id),
          })
    ),
    text: shellLabel("record.title"),
  };
};

const windowMenu = (): SubmenuOptions => ({
  items: [
    { item: "Minimize", text: shellLabel("window.minimize") },
    { item: "Maximize", text: shellLabel("window.zoom") },
  ],
  text: shellLabel("window.title"),
});

const helpMenu = (): SubmenuOptions => ({
  items: [
    command("welcome", shellLabel("app.welcome")),
    ...updateItems(),
    SEPARATOR,
    aboutItem(),
  ],
  text: shellLabel("help.title"),
});

/**
 * The complete menu bar for the given UI state, as plain data. macOS has
 * the app and Window menus; elsewhere their entries live under File and Help.
 */
export const buildMenuSpec = (
  state: ShellState,
  platform: Platform
): SubmenuOptions[] => {
  const shared = [
    fileMenu(state, platform),
    editMenu(platform),
    viewMenu(state, platform),
    goMenu(state, platform),
    recordMenu(state, platform),
  ];
  return platform === "macos"
    ? [appMenu(), ...shared, windowMenu()]
    : [...shared, helpMenu()];
};

/** What the menu depends on; it is only rebuilt when this changes. */
const menuKey = (state: ShellState): string =>
  [
    offerUpdates,
    state.hasProject,
    state.locale,
    state.theme,
    ...state.views,
    ...state.commands,
    ...state.recent.map((project) => `${project.id}=${project.name}`),
  ].join("|");

let currentKey = "";
let pending: Promise<void> = Promise.resolve();

const applyMenu = async (): Promise<void> => {
  const state = getShellState();
  const key = menuKey(state);
  if (key === currentKey) {
    return;
  }
  currentKey = key;
  const menu = await Menu.new({
    items: buildMenuSpec(state, hostPlatform()),
  });
  const previous = await menu.setAsAppMenu();
  await previous?.close();
};

/** Installs the native menu bar, or refreshes it after a state change. */
export const syncMenu = (): void => {
  if (hostPlatform() === "windows") {
    return;
  }
  // Serialised, so two quick state changes cannot interleave their rebuilds.
  pending = pending.then(applyMenu).catch(() => {
    currentKey = "";
  });
};

/** Builds the menu bar anew although nothing it depends on has changed. */
const rebuildMenu = (): void => {
  currentKey = "";
  syncMenu();
};

/** Leaves "Nach Updates suchen …" out of the menu from now on. */
export const withoutUpdates = (): void => {
  offerUpdates = false;
  syncMenu();
};
