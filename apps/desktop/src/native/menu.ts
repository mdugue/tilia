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
  runShellCommand,
  SHELL_VIEWS,
  shellLabel,
  shellViewLabel,
} from "@urahn/ui";
import type { ShellCommand, ShellState } from "@urahn/ui";

import tauriConfig from "../../src-tauri/tauri.conf.json";
import { quitWhenAllowed } from "./activity";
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

const isEditing = (): boolean =>
  document.activeElement !== null &&
  document.activeElement.closest(
    "input, textarea, [contenteditable='true']"
  ) !== null;

/**
 * Cmd+Z / Shift+Cmd+Z do what the user expects in both worlds: they revert
 * or repeat typing while a text field has focus, and step through the
 * project's change history otherwise.
 */
const REDO_KEYS: Record<Platform, string> = {
  linux: "Ctrl+Shift+Z",
  macos: "Cmd+Shift+Z",
  // What Windows programs use; the page also hears Ctrl+Shift+Z.
  windows: "Ctrl+Y",
};

const historyEntry = (
  kind: "undo" | "redo",
  enabled: boolean,
  platform: Platform
): MenuItemOptions => ({
  accelerator: kind === "undo" ? "CmdOrCtrl+Z" : REDO_KEYS[platform],
  action: () => {
    if (isEditing()) {
      // The only way to drive the webview's own text undo stack.
      // oxlint-disable-next-line typescript/no-deprecated -- no replacement exists for native text undo
      document.execCommand(kind);
    } else if (enabled) {
      runShellCommand(kind);
    }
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

/** Quit asks about unsaved changes first, which the predefined item cannot. */
const quitItem = (text: string): MenuItemOptions => ({
  accelerator: "CmdOrCtrl+Q",
  action: () => {
    void quitWhenAllowed(canLeavePage);
  },
  id: "quit",
  text,
});

/** Always answers, also when there is nothing new (`update.ts`). */
const updateItem = (): MenuItemOptions => ({
  action: () => {
    void checkForUpdate("asked");
  },
  id: "check-for-updates",
  text: shellLabel("app.checkForUpdates"),
});

const appMenu = (): SubmenuOptions => ({
  items: [
    aboutItem(),
    updateItem(),
    command("welcome", shellLabel("app.welcome")),
    SEPARATOR,
    command("view:settings", shellLabel("app.settings"), {
      accelerator: "CmdOrCtrl+,",
    }),
    SEPARATOR,
    { item: "Services", text: shellLabel("app.services") },
    SEPARATOR,
    { item: "Hide", text: shellLabel("app.hide") },
    { item: "HideOthers", text: shellLabel("app.hideOthers") },
    { item: "ShowAll", text: shellLabel("app.showAll") },
    SEPARATOR,
    quitItem(shellLabel("app.quit")),
  ],
  text: "Urahn",
});

/** Where macOS has the app menu, other systems end the File menu. */
const fileMenuEnd = (): Entry[] => [
  SEPARATOR,
  command("view:settings", shellLabel("app.settings"), {
    accelerator: "CmdOrCtrl+,",
  }),
  SEPARATOR,
  quitItem(shellLabel("app.exit")),
];

const fileMenu = (state: ShellState, platform: Platform): SubmenuOptions => ({
  items: [
    command("new-person", shellLabel("file.newPerson"), {
      accelerator: "CmdOrCtrl+N",
      enabled: state.hasProject,
    }),
    SEPARATOR,
    command("open-folder", shellLabel("file.openFolder"), {
      accelerator: "CmdOrCtrl+O",
    }),
    command("create-folder", shellLabel("file.createFolder"), {
      accelerator: "CmdOrCtrl+Shift+N",
    }),
    command("import-file", shellLabel("file.import"), {
      accelerator: "CmdOrCtrl+Shift+I",
    }),
    command("load-demo", shellLabel("file.loadDemo")),
    SEPARATOR,
    command("backup", shellLabel("file.backup"), {
      enabled: state.hasProject,
    }),
    command("transfer", shellLabel("file.export"), {
      accelerator: "CmdOrCtrl+E",
      enabled: state.hasProject,
    }),
    SEPARATOR,
    command("close-project", shellLabel("file.closeProject"), {
      accelerator: "CmdOrCtrl+Shift+W",
      enabled: state.hasProject,
    }),
    { item: "CloseWindow", text: shellLabel("file.closeWindow") },
    ...(platform === "macos" ? [] : fileMenuEnd()),
  ],
  text: shellLabel(platform === "macos" ? "file.title" : "file.titleWindows"),
});

const editMenu = (state: ShellState, platform: Platform): SubmenuOptions => ({
  items: [
    historyEntry("undo", state.canUndo, platform),
    historyEntry("redo", state.canRedo, platform),
    SEPARATOR,
    { item: "Cut", text: shellLabel("edit.cut") },
    { item: "Copy", text: shellLabel("edit.copy") },
    { item: "Paste", text: shellLabel("edit.paste") },
    { item: "SelectAll", text: shellLabel("edit.selectAll") },
  ],
  text: shellLabel("edit.title"),
});

/** A menu entry with a native check mark for the active choice. */
const choice = (
  id: ShellCommand,
  text: string,
  checked: boolean
): CheckMenuItemOptions => ({
  action: () => {
    runShellCommand(id);
  },
  checked,
  id,
  text,
});

const viewMenu = (state: ShellState, platform: Platform): SubmenuOptions => {
  const views: Entry[] = SHELL_VIEWS.filter((view) => view !== "settings").map(
    (view, index) =>
      command(`view:${view}`, shellViewLabel(view), {
        accelerator:
          index < MAX_VIEW_SHORTCUT ? `CmdOrCtrl+${index + 1}` : undefined,
        enabled: state.hasProject,
      })
  );
  return {
    items: [
      command("palette", shellLabel("view.search"), {
        accelerator: "CmdOrCtrl+K",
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
      ...(platform === "macos"
        ? [
            SEPARATOR,
            {
              item: "Fullscreen",
              text: shellLabel("view.fullscreen"),
            } as const,
          ]
        : []),
    ],
    text: shellLabel("view.title"),
  };
};

const goMenu = (state: ShellState): SubmenuOptions => ({
  items: [
    command("back", shellLabel("go.back"), {
      accelerator: "CmdOrCtrl+[",
      enabled: state.hasProject,
    }),
    command("forward", shellLabel("go.forward"), {
      accelerator: "CmdOrCtrl+]",
      enabled: state.hasProject,
    }),
    command("up", shellLabel("go.up"), {
      accelerator: "CmdOrCtrl+Up",
      enabled: state.hasProject,
    }),
  ],
  text: shellLabel("go.title"),
});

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
    updateItem(),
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
    editMenu(state, platform),
    viewMenu(state, platform),
    goMenu(state),
  ];
  return platform === "macos"
    ? [appMenu(), ...shared, windowMenu()]
    : [...shared, helpMenu()];
};

/** What the menu depends on; it is only rebuilt when this changes. */
const menuKey = (state: ShellState): string =>
  [
    state.hasProject,
    state.canUndo,
    state.canRedo,
    state.locale,
    state.theme,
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
  // Serialised, so two quick state changes cannot interleave their rebuilds.
  pending = pending.then(applyMenu).catch(() => {
    currentKey = "";
  });
};
