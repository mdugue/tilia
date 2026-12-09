import { i18n, isLocale, setLocale, SOURCE_LOCALE } from "../i18n";
import type { Locale } from "../i18n";
import { acceleratorOf, COMMAND_IDS } from "../keys/catalog";
import type { CommandId } from "../keys/catalog";
import { boundCommandIds, runCommand, useLiveCommands } from "../keys/commands";
import { runBackup } from "../lib/backup-action";
import { run } from "../lib/run";
import { stepWithKeys } from "../lib/undo-keys";
import {
  loadDemoProject,
  openFolder,
  pickAndImport,
  projectName,
  useApp,
} from "../state/app";
import { goBack, goForward, goUp, navigate } from "../state/router";
import { themePreference } from "../state/settings";
import type { ThemeChoice } from "../state/settings";
import {
  openNewPerson,
  openPalette,
  openExport,
  openWelcome,
} from "../state/ui";
import { NAV_ITEMS } from "./nav";
import type { NavView } from "./nav";
import { openProjects } from "./projects-dialog";
import { toggleSidebar } from "./sidebar-layout";

/*
 * What a native shell (menu bar, window chrome) needs from the UI, without
 * the UI knowing anything about Tauri: commands to run, the state that
 * enables them, and localised labels.
 */

export type ShellCommand =
  | "palette"
  | "new-person"
  | "transfer"
  | "backup"
  | "welcome"
  | "import-file"
  | "open-folder"
  | "create-folder"
  | "load-demo"
  | "projects"
  | "undo"
  | "redo"
  | "back"
  | "forward"
  | "up"
  | "toggle-sidebar"
  | `command:${CommandId}`
  | `view:${NavView}`
  | `theme:${ThemeChoice}`
  | `locale:${Locale}`;

export interface ShellState {
  hasProject: boolean;
  projectName: string;
  locale: Locale;
  theme: ThemeChoice;
  /** What the page offers of `RECORD_MENU`; the rest is greyed out. */
  commands: readonly CommandId[];
}

/** The menu "Eintrag" / "Record": what a record's page can do, by key. */
export const RECORD_MENU: readonly (CommandId | "-")[] = [
  "record.edit",
  "edit.save",
  "edit.cancel",
  "-",
  "record.previous",
  "record.next",
  "record.back",
  "record.tree",
  "-",
  "record.delete",
];

const isCommandId = (value: string): value is CommandId =>
  COMMAND_IDS.some((id) => id === value);

export const SHELL_VIEWS: readonly NavView[] = NAV_ITEMS.map(
  (item) => item.view
);

const THEMES: readonly ThemeChoice[] = ["system", "light", "dark"];
const isTheme = (value: string): value is ThemeChoice =>
  THEMES.some((theme) => theme === value);
const isView = (value: string): value is NavView =>
  SHELL_VIEWS.some((view) => view === value);

const SIMPLE: Record<string, () => void> = {
  back: goBack,
  backup: () => {
    void runBackup();
  },
  forward: goForward,
  up: goUp,
  projects: openProjects,
  "create-folder": () => {
    void run(async () => await openFolder("create"));
  },
  "import-file": () => {
    void run(pickAndImport);
  },
  "load-demo": () => {
    void run(async () => {
      await loadDemoProject("small");
    });
  },
  "new-person": () => {
    openNewPerson();
  },
  "open-folder": () => {
    void run(async () => await openFolder("open"));
  },
  palette: () => {
    openPalette();
  },
  "toggle-sidebar": toggleSidebar,
  transfer: () => {
    openExport();
  },
  redo: () => {
    void stepWithKeys("redo", "menu");
  },
  undo: () => {
    void stepWithKeys("undo", "menu");
  },
  welcome: () => {
    openWelcome();
  },
};

/** Runs a command exactly as the matching in-app control would. */
export const runShellCommand = (command: ShellCommand): void => {
  const simple = SIMPLE[command];
  if (simple) {
    simple();
    return;
  }
  const [kind, value = ""] = command.split(":");
  if (kind === "command" && isCommandId(value)) {
    runCommand(value);
  } else if (kind === "view" && isView(value)) {
    navigate({ view: value });
  } else if (kind === "theme" && isTheme(value)) {
    themePreference.set(value);
  } else if (kind === "locale" && isLocale(value)) {
    void setLocale(value);
  }
};

export const getShellState = (): ShellState => {
  const state = useApp.getState();
  const theme = themePreference.get().value;
  const bound = new Set(boundCommandIds());
  return {
    commands: RECORD_MENU.filter(
      (id): id is CommandId => id !== "-" && bound.has(id)
    ),
    hasProject: state.phase === "ready",
    locale: isLocale(i18n.language) ? i18n.language : SOURCE_LOCALE,
    projectName: projectName(state),
    theme: isTheme(theme) ? theme : "system",
  };
};

/** Calls `listener` whenever something in `ShellState` may have changed. */
export const subscribeShell = (listener: () => void): (() => void) => {
  const stopApp = useApp.subscribe(listener);
  const stopTheme = themePreference.subscribe(listener);
  const stopCommands = useLiveCommands.subscribe(listener);
  i18n.on("languageChanged", listener);
  return () => {
    stopApp();
    stopCommands();
    stopTheme();
    i18n.off("languageChanged", listener);
  };
};

/** Localised menu label, e.g. `shellLabel("file.title")`. */
export const shellLabel = (key: string): string => i18n.t(`menu:${key}`);

export type NativeText =
  | "createFolderTitle"
  | "kindGedcom"
  | "kindGedzip"
  | "kindProject"
  | "kindTree"
  | "openFolderTitle"
  | "updateAvailable"
  | "updateAvailableText"
  | "updateFailed"
  | "updateFailedText"
  | "updateLater"
  | "updateNone"
  | "updateNoneText"
  | "updateNow"
  | "updateOk"
  | "updateUnknown"
  | "updateUnknownText";

/**
 * Localised text for something the shell shows itself (file dialogs, the
 * question about an update, which takes its versions). What goes wrong in
 * a file dialog is a `KnownProblemError`, which the app puts into words.
 */
export const shellText = (
  key: NativeText,
  values: Record<string, string> = {}
): string => i18n.t(`start:native.${key}`, values);

/** Localised name of a command of the key catalog. */
export const shellCommandLabel = (id: CommandId): string =>
  i18n.t(`shell:commands.${id}`);

/** The keys of a command for a native menu; none for a single key. */
export const shellAccelerator = (
  id: CommandId,
  platform: "macos" | "windows" | "linux"
): string | undefined => acceleratorOf(id, platform === "macos");

/** Localised name of a view, as shown in the sidebar. */
export const shellViewLabel = (view: NavView): string =>
  i18n.t(`shell:nav.${view}`);
