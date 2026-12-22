import type { PickedFile, ProjectRef } from "@urahn/core";

import { currentLocale, i18n, isLocale, setLocale } from "../i18n";
import type { Locale } from "../i18n";
import { acceleratorOf, COMMAND_IDS } from "../keys/catalog";
import type { CommandId } from "../keys/catalog";
import { boundCommandIds, runCommand, useLiveCommands } from "../keys/commands";
import { runSave } from "../lib/backup-action";
import { run } from "../lib/run";
import { stepWithKeys } from "../lib/undo-keys";
import {
  loadDemoProject,
  openFolder,
  openProject,
  projectName,
  useApp,
  whenStarted,
} from "../state/app";
import { pickAndImport } from "../state/merging";
import { openFile, pickAndOpen } from "../state/opening";
import { subscribePreviewFeatures } from "../state/preview-features";
import { goBack, goForward, goUp, navigate } from "../state/router";
import { themePreference } from "../state/settings";
import type { ThemeChoice } from "../state/settings";
import { openNewPerson, openPalette } from "../state/ui";
import { openExport } from "./export-dialog";
import { NAV_ITEMS, shownViews } from "./nav";
import type { NavView } from "./nav";
import { currentWindowTitle, subscribePageTitle } from "./page-title";
import { openCreateProject, openDuplicate } from "./project-actions";
import { openProjects } from "./projects-dialog";
import { openRename } from "./rename-dialog";
import { toggleSidebar } from "./sidebar-layout";
import { openWelcome } from "./welcome-dialog";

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
  | "open-file"
  | "import-file"
  | "new-project"
  | "rename"
  | "duplicate"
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
  | `project:${string}`
  | `view:${NavView}`
  | `theme:${ThemeChoice}`
  | `locale:${Locale}`;

export interface ShellState {
  hasProject: boolean;
  projectName: string;
  /** The page, then the project: "Anna Lindner – Meine Familie". */
  windowTitle: string;
  locale: Locale;
  theme: ThemeChoice;
  /** What the page offers of `RECORD_MENU`; the rest is greyed out. */
  commands: readonly CommandId[];
  /** The other projects, the one changed last first ("Zuletzt geöffnet"). */
  recent: readonly RecentProject[];
  /** The sections that show now; a switched-off preview feature is missing. */
  views: readonly NavView[];
}

export type RecentProject = Pick<ProjectRef, "id" | "name">;

/** How many projects the menu "Zuletzt geöffnet" lists. */
const RECENT_LIMIT = 8;

/** Opens a project of the list by its id, as the projects dialog does. */
const openListedProject = (id: string): void => {
  const ref = useApp.getState().projects.find((project) => project.id === id);
  if (ref) {
    void run(async () => await openProject(ref));
  }
};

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
    void runSave();
  },
  forward: goForward,
  up: goUp,
  projects: openProjects,
  "create-folder": () => {
    void run(async () => await openFolder("create"));
  },
  duplicate: openDuplicate,
  "new-project": () => {
    openCreateProject();
  },
  "open-file": () => {
    void run(pickAndOpen);
  },
  "import-file": () => {
    void run(pickAndImport);
  },
  rename: openRename,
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
  // Split at the first colon only: a project's id is a path, which may
  // hold one itself (`C:\…`).
  const colon = command.indexOf(":");
  const kind = command.slice(0, colon);
  const value = command.slice(colon + 1);
  if (kind === "project") {
    openListedProject(value);
  } else if (kind === "command" && isCommandId(value)) {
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
    locale: currentLocale(),
    projectName: projectName(state),
    recent: state.projects
      .filter(
        (project) =>
          project.id !== state.project?.ref.id && project.id !== state.blankId
      )
      .slice(0, RECENT_LIMIT),
    theme: isTheme(theme) ? theme : "system",
    views: shownViews(),
    windowTitle: currentWindowTitle(),
  };
};

/** What the system asks the app to open (a file double-clicked in Finder). */
export type SystemItem =
  | { kind: "project"; ref: ProjectRef }
  | { kind: "file"; file: PickedFile };

/**
 * Opens what the system handed the app: a project folder as it is, a
 * file as "Datei öffnen …" does (D-119).
 * Waits until the app has started, so a double-click that started the app
 * opens the file after the last project, not before it. `load` reads the
 * file; what goes wrong there is reported like any failed import.
 */
export const openFromSystem = async (
  load: () => Promise<SystemItem | null>
): Promise<void> => {
  await whenStarted();
  await run(async () => {
    const item = await load();
    if (item?.kind === "project") {
      await openProject(item.ref);
    } else if (item?.kind === "file") {
      await openFile(item.file);
    }
  });
};

/** Calls `listener` whenever something in `ShellState` may have changed. */
export const subscribeShell = (listener: () => void): (() => void) => {
  const stopApp = useApp.subscribe(listener);
  const stopTheme = themePreference.subscribe(listener);
  const stopCommands = useLiveCommands.subscribe(listener);
  const stopPreviews = subscribePreviewFeatures(listener);
  const stopTitle = subscribePageTitle(listener);
  i18n.on("languageChanged", listener);
  return () => {
    stopApp();
    stopPreviews();
    stopTitle();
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
