import { createLocalStorage } from "@ui-sdk/core";
import {
  applyActions,
  buildSnapshot,
  withNameScript,
  createDemoTree,
  diffRows,
  DraftUnsupportedError,
  createLargeDemoTree,
  DEMO_PROJECT_NAME,
  demoText,
  exportGedcom,
  exportUrahnArchive,
  importGedcom,
  setSurnamePrefixSplit,
  importGedzip,
  importUrahnArchive,
  urahnArchiveAsGedzip,
  LARGE_DEMO_PROJECT_NAME,
  isGedzip,
  isGenealogyFile,
  KnownProblemError,
  mediaItems,
  META_KEYS,
  NO_DIFF,
  openTreeStore,
  planMerge,
  pruneOrphanMedia,
  readIncoming,
  recordAction,
  replayActions,
  setKeptApart,
  URAHN_ARCHIVE_EXTENSION,
  UrahnArchiveError,
  URAHN_ARCHIVE_MIME,
  UnsupportedFileTypeError,
  withoutAdded,
  writeMerge,
  exportStand,
  keepStand,
  storedBases,
  packGedzip,
  uuidv7,
} from "@urahn/core";
import type {
  ChangeEntry,
  FileStand,
  MergeBase,
  DraftAction,
  DraftDiff,
  GedcomExport,
  GedcomImportReport,
  GedcomVersion,
  IncomingTree,
  MediaFileRef,
  MergeOptions,
  MergePlan,
  OpenProject,
  PickedFile,
  PosterDesign,
  ProjectRef,
  UrahnPlatform,
  TreeRows,
  TreeSnapshot,
  TreeStore,
  Tx,
} from "@urahn/core";
import { create } from "zustand";

import { resetListPlaces } from "../components/data-table/use-list-virtualizer";
import { currentLocale, i18n } from "../i18n";
import { whileBusy } from "../lib/busy";
import { asLongWork } from "../lib/long-work";
import { resetScrollPlaces } from "../lib/scroll-place";
import { forgetIgnoredIssues } from "../views/sanity/store";
import {
  forgetSteps,
  lastStep,
  recordStep,
  stepBack,
  stepCounts,
  stepForward,
} from "./draft-steps";
import type { DraftStep } from "./draft-steps";
import { loadHistory } from "./history";
import { resetLists } from "./lists";
import { useMorphSources } from "./morph-sources";
import { rememberName, withNames } from "./project-names";
import {
  canLeavePage,
  enterTree,
  nameTree,
  resetSections,
  treeOf,
} from "./router";
import { nameScriptPreference } from "./settings";
import { forgetProjectKeys, STORAGE_KEYS } from "./storage-keys";
import { rememberTree } from "./trees";

type AppPhase = "start" | "opening" | "ready";

export interface AppState {
  platform: UrahnPlatform | null;
  phase: AppPhase;
  projects: ProjectRef[];
  project: OpenProject | null;
  store: TreeStore | null;
  /** What the views show: the stored tree with an open draft on top. */
  snapshot: TreeSnapshot | null;
  /** The tree as it is stored. The same object as `snapshot` without a draft. */
  stored: TreeSnapshot | null;
  /** The stored rows both snapshots are built from. */
  rows: TreeRows | null;
  /**
   * The designs kept in Gestalten, beside the tree: keeping one leaves
   * `snapshot` the same object, so no view works anything out again.
   */
  designs: ReadonlyMap<string, PosterDesign>;
  /**
   * What the open edit page has done and not stored yet, one entry per user
   * action; `null` while no edit page is open. See `mutate`.
   */
  draft: readonly DraftAction[] | null;
  /** What saving the draft will add, change and remove. */
  draftDiff: DraftDiff;
  /** Increases with every snapshot refresh. */
  revision: number;
  undoDepth: number;
  redoDepth: number;
  /**
   * The person chosen in "Familie"; `null` shows everybody. Nobody is chosen
   * for the user: it begins without one in each session, and only pressing a
   * person there, "show in tree" or reading a profile sets it.
   */
  treeRootId: string | null;
  /** Result of the most recent GEDCOM import, for the summary dialog. */
  lastImport: GedcomImportReport | null;
  /** The empty project the app made by itself, while it is still that. */
  blankId: string | null;
  /** The project that should have opened and did not, to be said once. */
  missedProject: ProjectProblem | null;
}

/** A project that could not be opened, and why. */
interface ProjectProblem {
  name: string;
  error: unknown;
}

export const useApp = create<AppState>(() => ({
  blankId: null,
  designs: new Map(),
  missedProject: null,
  treeRootId: null,
  draft: null,
  draftDiff: NO_DIFF,
  lastImport: null,
  phase: "start",
  platform: null,
  project: null,
  projects: [],
  revision: 0,
  rows: null,
  snapshot: null,
  store: null,
  stored: null,
  redoDepth: 0,
  undoDepth: 0,
}));

/** When the open project was opened; the keys undo nothing older. */
let openedAt = 0;

/** The depths of the change history. */
const depthsOf = async (store: TreeStore) => {
  const [undoDepth, redoDepth] = await Promise.all([
    store.undoDepth(),
    store.redoDepth(),
  ]);
  return { redoDepth, undoDepth };
};

const lastProject = createLocalStorage(STORAGE_KEYS.lastProject);
/** The empty project the app made by itself, so that it always has one. */
const blankProject = createLocalStorage(STORAGE_KEYS.blankProject);

const setBlank = (id: string | null): void => {
  if (id) {
    blankProject.set(id);
  } else {
    blankProject.remove();
  }
  useApp.setState({ blankId: id });
};

/**
 * The open project is one the user means to keep, even while it is still
 * empty (it was named, or given a file): it no longer gives way.
 */
export const keepProject = (): void => {
  const { blankId, project } = useApp.getState();
  if (blankId !== null && blankId === project?.ref.id) {
    setBlank(null);
  }
};

/**
 * The last thing done on a page whose work the user gave up when it was
 * asked: a page that was stored holds no steps any more.
 */
let givenUp: DraftStep["states"] | undefined;

/**
 * Asks the page being edited, if any, whether it may be left for another
 * project: its changes are saved or dropped first, or nothing happens.
 */
export const mayLeaveProject = async (): Promise<boolean> => {
  if (useApp.getState().project === null) {
    return true;
  }
  const agreed = await canLeavePage();
  givenUp = agreed ? lastStep()?.states : undefined;
  return agreed;
};

/**
 * Asked once more right before the next project takes the place of the open
 * one: reading a file in takes a while, and what was entered here meanwhile
 * is stored like on every other way out. A page that cannot be left stays.
 */
const leavePage = async (): Promise<void> => {
  const last = lastStep()?.states;
  const isGivenUp = last !== undefined && last === givenUp;
  if (isDrafting() && !isGivenUp && !(await mayLeaveProject())) {
    throw new DraftUnsupportedError("Opening another project");
  }
};

/**
 * The project before could be worked on until now. What its page stores on
 * the way out goes to its file on the computer as well; the page is there
 * while that is written, so it is asked again after it.
 */
const leaveProject = async (): Promise<void> => {
  await leavePage();
  await settleProject();
  await leavePage();
};

const EXTENSION = /\.[^.]+$/u;
export const IMPORT_EXTENSIONS = [URAHN_ARCHIVE_EXTENSION, "ged", "gdz", "zip"];

export const requirePlatform = (): UrahnPlatform => {
  const { platform } = useApp.getState();
  if (!platform) {
    throw new Error("Urahn has not been initialised with a platform");
  }
  return platform;
};

const requireStore = (): TreeStore => {
  const { store } = useApp.getState();
  if (!store) {
    throw new Error("No project is open");
  }
  return store;
};

/** The project changed most recently first. */
export const byRecent = (a: ProjectRef, b: ProjectRef): number =>
  (b.updatedAt ?? 0) - (a.updatedAt ?? 0);

const refreshProjects = async (): Promise<void> => {
  const projects = await requirePlatform().listProjects();
  useApp.setState({ projects: withNames(projects) });
};

/** How names are shown on this device (`nameScriptPreference`). */
const nameScript = () => nameScriptPreference.get().value;

/** The stored tree and, with a draft's actions, the tree the views show. */
const snapshotsOf = (
  rows: TreeRows,
  draft: readonly DraftAction[] | null,
  stored: TreeSnapshot = buildSnapshot(rows, nameScript())
): {
  draftDiff: DraftDiff;
  rows: TreeRows;
  snapshot: TreeSnapshot;
  stored: TreeSnapshot;
} => {
  if (!draft || draft.length === 0) {
    return { draftDiff: NO_DIFF, rows, snapshot: stored, stored };
  }
  const shown = applyActions(rows, draft);
  return {
    draftDiff: diffRows(rows, shown, draft),
    rows,
    snapshot: buildSnapshot(shown, stored.nameScript),
    stored,
  };
};

// Another script for names changes no data: the snapshots only show them
// differently, here and in every other tab of this device.
nameScriptPreference.subscribe(() => {
  const script = nameScript();
  useApp.setState((state) => {
    if (!(state.snapshot && state.stored)) {
      return {};
    }
    const stored = withNameScript(state.stored, script);
    const snapshot =
      state.snapshot === state.stored
        ? stored
        : withNameScript(state.snapshot, script);
    return { snapshot, stored };
  });
});

/** Reloads the snapshot after a write. An open draft stays on top of it. */
export const refresh = async (): Promise<void> => {
  const store = requireStore();
  const [rows, designs, depths] = await Promise.all([
    store.rows(),
    store.designs(),
    depthsOf(store),
  ]);
  useApp.setState((state) =>
    // Another project was opened meanwhile: this tree is not its own.
    state.store === store
      ? {
          ...snapshotsOf(rows, state.draft),
          designs,
          ...depths,
          revision: state.revision + 1,
        }
      : {}
  );
};

const closing = new Set<() => Promise<void>>();

/**
 * Registers work that has to end while the project is still open (a write
 * to its file on the computer). Returns what takes it off again.
 */
export const beforeProjectCloses = (
  settle: () => Promise<void>
): (() => void) => {
  closing.add(settle);
  return () => {
    closing.delete(settle);
  };
};

/** Work in several steps on the open project, which stays open until its end. */
const whileOpen = async <T>(work: () => Promise<T>): Promise<T> => {
  const running = work();
  const settled = beforeProjectCloses(async () => {
    await Promise.allSettled([running]);
  });
  try {
    return await running;
  } finally {
    settled();
  }
};

const settleProject = async (): Promise<void> => {
  await Promise.all(
    [...closing].map(async (settle) => {
      await settle();
    })
  );
};

const isEmptyTree = ({ meta: _meta, ...records }: TreeRows): boolean =>
  Object.values(records).every((list: readonly unknown[]) => list.length === 0);

/**
 * The open project is the empty one the app made by itself and nothing
 * was done in it yet: what the user opens next takes its place.
 */
const isUntouchedBlank = (state: AppState): boolean =>
  state.project !== null &&
  state.project.ref.id === state.blankId &&
  state.undoDepth === 0 &&
  state.redoDepth === 0 &&
  state.draft === null &&
  state.rows !== null &&
  isEmptyTree(state.rows);

/** Whether the project open now would give way to the next one. */
export const useReplaceable = (): boolean => useApp(isUntouchedBlank);

/** Deletes a project, and with it what this device kept for it. */
const dropProject = async (ref: ProjectRef): Promise<void> => {
  await requirePlatform().deleteProject(ref);
  forgetProjectKeys(ref.id);
  forgetIgnoredIssues(ref.id);
};

/** Builds the content of a project that was just made, and says how it went. */
type Prepare<T> = (store: TreeStore) => Promise<T>;

const nothingToPrepare: Prepare<null> = async () => await Promise.resolve(null);

/** How the address follows a project that opens, see `enterTree`. */
type Arrival = Parameters<typeof enterTree>[0];

/** Runs what it is given one after the other, never two at once. */
const createQueue = () => {
  let last: Promise<unknown> = Promise.resolve();
  return async <T>(work: () => Promise<T>): Promise<T> => {
    const next = last.then(work);
    last = next.catch(() => null);
    return await next;
  };
};

/** The projects open one after the other. */
const inTurn = createQueue();

/** Shows a project that was just made or picked, once it is its turn. */
const activate = async <T>(
  project: OpenProject,
  prepare: Prepare<T>,
  arrival?: Arrival
): Promise<T> =>
  await inTurn(async () => await replaceProject(project, prepare, arrival));

/**
 * Opens a project this device keeps. Its database is opened in its turn
 * too: the desktop app has one connection for each, and the project before
 * may be this one, on its way out.
 */
const activateKept = async (
  ref: ProjectRef,
  arrival: Arrival = "next"
): Promise<void> => {
  await inTurn(async () => {
    if (useApp.getState().project?.ref.id === ref.id) {
      // Asked for twice in quick succession.
      enterTree(arrival);
      return;
    }
    await replaceProject(
      await requirePlatform().openProject(ref),
      nothingToPrepare,
      arrival
    );
  });
};

const replaceProject = async <T>(
  project: OpenProject,
  prepare: Prepare<T>,
  arrival: Arrival = "next"
): Promise<T> => {
  const previous = useApp.getState().project;
  useApp.setState({ phase: "opening" });
  // In the same step as the project is put into the app: a page of the one
  // before would otherwise be drawn with this one's data and stay.
  const showProject = (id: string, isInstead: boolean): void => {
    lastProject.set(id);
    resetSections();
    resetListPlaces();
    resetScrollPlaces();
    useMorphSources.setState({}, true);
    resetLists();
    loadHistory(id);
    // A page of the project before has no place here; it was asked first.
    enterTree(arrival === "next" && isInstead ? "instead" : arrival);
  };
  // What a project needs to open is said; what `prepare` builds says itself.
  const load = async (): Promise<{
    prepared: T;
    replaced: OpenProject | null;
  }> => {
    const store = await whileBusy(
      "opening",
      async () => await openTreeStore(project.db, { name: project.ref.name })
    );
    const prepared = await prepare(store);
    // Only what is known of the project's files depends on it.
    await rememberTree(project.ref.id, project.db).catch(() => null);
    const [rows, designs, depths] = await whileBusy(
      "opening",
      async () =>
        await Promise.all([store.rows(), store.designs(), depthsOf(store)])
    );
    const snapshots = snapshotsOf(rows, null);
    await leaveProject();
    const replaced = isUntouchedBlank(useApp.getState()) ? previous : null;
    openedAt = Date.now();
    nameTree(project.ref.id);
    useApp.setState((state) => ({
      ...snapshots,
      designs,
      draft: null,
      treeRootId: null,
      phase: "ready",
      project,
      ...depths,
      revision: state.revision + 1,
      store,
    }));
    showProject(project.ref.id, previous === null || replaced !== null);
    return { prepared, replaced };
  };
  let loaded: Awaited<ReturnType<typeof load>>;
  try {
    loaded = await load();
  } catch (error) {
    await project.db.close().catch(() => null);
    useApp.setState({ phase: previous ? "ready" : "start" });
    throw error;
  }
  const { prepared, replaced } = loaded;
  if (previous && previous.db !== project.db) {
    // Switching projects (e.g. from the native menu): release the old one.
    await previous.db.close().catch(() => null);
  }
  if (replaced && replaced.ref.id !== project.ref.id) {
    setBlank(null);
    await dropProject(replaced.ref).catch(() => null);
  }
  rememberName(project.ref.id, projectName(useApp.getState()));
  await refreshProjects();
  return prepared;
};

/**
 * Opens a project if it can (a folder whose permission lapsed cannot), and
 * otherwise says why.
 */
const tryOpen = async (
  ref: ProjectRef,
  arrival: Arrival
): Promise<{ failed: unknown } | null> => {
  try {
    await activateKept(ref, arrival);
    return null;
  } catch (error) {
    if (error instanceof DraftUnsupportedError) {
      // The page being edited stays, whichever project would be next.
      throw error;
    }
    return { failed: error };
  }
};

/** An empty project, made by the app itself: see `isUntouchedBlank`. */
const openBlankProject = async (): Promise<void> => {
  const project = await requirePlatform().createProject(
    i18n.t("start:create.defaultName")
  );
  setBlank(project.ref.id);
  await activateNew(project, nothingToPrepare, "instead");
};

/**
 * The project to go on with when none is open: the one the address names
 * (at the start), else the one that was open when the app was last left,
 * else the one changed most recently, else a new empty one. The app never
 * stands without a project. Returns the project that should have opened
 * first and did not.
 */
const openSomeProject = async ({
  except,
  address,
}: {
  except?: string;
  /** The address the app was started with. */
  address?: string;
}): Promise<ProjectProblem | null> => {
  const { projects } = useApp.getState();
  const named = address === undefined ? null : treeOf(address);
  const lastId = lastProject.get();
  const candidates = [
    ...new Set([
      ...projects.filter((entry) => entry.id === named),
      ...projects.filter((entry) => entry.id === lastId),
      ...projects.toSorted(byRecent),
    ]),
  ].filter((entry) => entry.id !== except);
  let missed: ProjectProblem | null =
    named === null || candidates.some((entry) => entry.id === named)
      ? null
      : { error: new KnownProblemError("project-not-here"), name: "" };
  for (const ref of candidates) {
    // Only the project the address means has a page to come back to.
    const isMeant = address !== undefined && ref.id === (named ?? lastId);
    const outcome = await tryOpen(ref, isMeant ? "stay" : "instead");
    if (!outcome) {
      return missed;
    }
    missed ??= { error: outcome.failed, name: ref.name };
  }
  await openBlankProject();
  return missed;
};

const startApp = async (platform: UrahnPlatform): Promise<void> => {
  useApp.setState({ blankId: blankProject.get() ?? null, platform });
  await refreshProjects();
  // A reload stays where it was, and a link leads to the tree it is from.
  const missedProject = await openSomeProject({
    address: globalThis.location.hash,
  });
  useApp.setState({ missedProject });
};

let starting: Promise<void> | undefined;

const { promise: started, resolve: markStarted } =
  Promise.withResolvers<true>();

/** Resolves once the app has started and opened its first project. */
export const whenStarted = async (): Promise<void> => {
  await started;
};

// An address that names no project starts with the one of the tab in use, not
// of whichever tab opened one most recently.
globalThis.addEventListener?.("focus", () => {
  const { project } = useApp.getState();
  if (project) {
    lastProject.set(project.ref.id);
  }
});

/**
 * Starts the app once: a second call (React runs a mount's effects twice
 * while developing) waits for the first instead of making a second empty
 * project.
 */
export const initApp = async (platform: UrahnPlatform): Promise<void> => {
  starting ??= (async () => {
    try {
      await startApp(platform);
      markStarted(true);
    } catch (error) {
      // A start that failed may be tried again.
      starting = undefined;
      throw error;
    }
  })();
  await starting;
};

/** Opens another project. False when the page being edited stays. */
export const openProject = async (
  ref: ProjectRef,
  arrival?: Arrival
): Promise<boolean> => {
  if (!(await mayLeaveProject())) {
    return false;
  }
  await activateKept(ref, arrival);
  return true;
};

/**
 * The address names another project than the open one: Back leads into the
 * one before, or a link was opened in this tab. False when the page being
 * edited stays.
 */
export const openAddressed = async (id: string): Promise<boolean> => {
  await refreshProjects();
  const ref = useApp.getState().projects.find((entry) => entry.id === id);
  if (!ref) {
    throw new KnownProblemError("project-not-here");
  }
  return await openProject(ref, "stay");
};

/** Creates an empty project and opens it. The caller asks `mayLeaveProject`. */
export const createProject = async (name: string): Promise<void> => {
  const project = await requirePlatform().createProject(name);
  await activateNew(project, nothingToPrepare);
};

export type DemoKind = "small" | "large";

/**
 * Creates one of the bundled demo projects, with real portrait pictures
 * (`demo-portraits`, loaded on demand) and generated photos and documents.
 * `onProgress` gets 0..1 while it is being built.
 */
export const loadDemoProject = async (
  kind: DemoKind = "small",
  onProgress?: (fraction: number) => void
): Promise<boolean> => {
  if (!(await mayLeaveProject())) {
    return false;
  }
  const platform = requirePlatform();
  // First, so that no empty project stays behind where it cannot be loaded.
  const { demoPortraitProvider } = await import("../demo-portraits/provider");
  const large = kind === "large";
  const locale = currentLocale();
  const project = await platform.createProject(
    large ? LARGE_DEMO_PROJECT_NAME : demoText(locale, DEMO_PROJECT_NAME)
  );
  const prepare = async (store: TreeStore): Promise<void> => {
    const options = {
      derivatives: platform.derivatives,
      files: project.media,
      locale,
      onProgress,
      portraits: demoPortraitProvider(),
    };
    await (large
      ? createLargeDemoTree(store, options)
      : createDemoTree(store, options));
  };
  await activateNew(project, prepare);
  return true;
};

export const openFolder = async (mode: "open" | "create"): Promise<boolean> => {
  if (!(await mayLeaveProject())) {
    return false;
  }
  const project = await requirePlatform().openFolder?.(mode);
  if (!project) {
    return false;
  }
  await activate(project, nothingToPrepare);
  return true;
};

const extensionOfFile = (name: string): string =>
  name.toLowerCase().split(".").at(-1) ?? "";

/** A project backup of Urahn's own, not a family file of any program. */
export const isArchiveFile = (file: PickedFile): boolean =>
  extensionOfFile(file.name) === URAHN_ARCHIVE_EXTENSION;

/**
 * The GEDCOM reader refuses nothing, so it is asked first whether this is
 * a family file at all: a picture would become an empty project.
 */
const requireGenealogyFile = (file: PickedFile): void => {
  if (!isGenealogyFile(file.bytes)) {
    throw new KnownProblemError("not-family-file", {
      params: { name: file.name },
    });
  }
};

/**
 * Opens a project that was just made. If that fails, the project goes
 * again, so nothing half made is left behind.
 */
const activateNew = async <T>(
  project: OpenProject,
  prepare: Prepare<T>,
  arrival?: Arrival
): Promise<T> => {
  try {
    return await activate(project, prepare, arrival);
  } catch (error) {
    await dropProject(project.ref).catch(() => null);
    await refreshProjects().catch(() => null);
    throw error;
  }
};

const importGenealogyFile = async (
  file: PickedFile
): Promise<GedcomImportReport> => {
  requireGenealogyFile(file);
  const platform = requirePlatform();
  const name = file.name.replace(EXTENSION, "");
  const project = await platform.createProject(name);
  return await activateNew(project, async (store) => {
    const services = {
      derivatives: platform.derivatives,
      files: project.media,
      store,
    };
    const report = isGedzip(file.bytes)
      ? await importGedzip(services, file.bytes, { fileName: file.name })
      : await importGedcom(services, file.bytes, { fileName: file.name });
    if (report.homePersonId) {
      const home = report.homePersonId;
      await store.write(
        (tx) => {
          tx.setMeta(META_KEYS.homePersonId, home);
        },
        { log: false }
      );
    }
    return report;
  });
};

/** What an archive itself lacks is a damaged file; the rest is not. */
const asUnreadable = (error: unknown, file: PickedFile): unknown =>
  error instanceof UrahnArchiveError
    ? new KnownProblemError("unreadable-file", {
        cause: error,
        params: { name: file.name },
      })
    : error;

/** Imports a file as a new project; a GEDCOM file comes with its report. */
const importAsProject = async (
  file: PickedFile
): Promise<GedcomImportReport | null> => {
  if (!isArchiveFile(file)) {
    return await importGenealogyFile(file);
  }
  try {
    return await activateNew(
      await importUrahnArchive(requirePlatform(), file.bytes),
      nothingToPrepare
    );
  } catch (error) {
    throw asUnreadable(error, file);
  }
};

/**
 * Imports a `.urahn`, `.ged` or `.gdz` file as a new project and opens it.
 * The caller asks `mayLeaveProject`.
 */
export const importAsked = async (file: PickedFile): Promise<void> => {
  const report = await whileBusy(
    "importing",
    async () =>
      await asLongWork(
        async () => await importAsProject(file),
        () => ({ body: file.name, title: i18n.t("transfer:report.title") })
      )
  );
  // The report comes once the project stands on its overview: whatever
  // is done from the report then is not undone by that way there.
  useApp.setState({ lastImport: report });
};

/** The same; false when the page being edited stays and nothing was imported. */
export const importFile = async (file: PickedFile): Promise<boolean> => {
  if (!(await mayLeaveProject())) {
    return false;
  }
  await importAsked(file);
  return true;
};

/** A file of another kind, in the words the app has for it. */
export const asFamilyFileProblem = (error: unknown): unknown => {
  if (error instanceof UnsupportedFileTypeError) {
    const [name = ""] = error.fileNames;
    return new KnownProblemError("not-family-file", { params: { name } });
  }
  return error;
};

export const pickImportFile = async (): Promise<PickedFile[]> => {
  try {
    return await requirePlatform().files.pickFile({
      extensions: IMPORT_EXTENSIONS,
    });
  } catch (error) {
    throw asFamilyFileProblem(error);
  }
};

/** How many other tabs have `project` open, as far as this one knows. */
export const othersOn = (project: OpenProject): number => {
  let others = 0;
  const leave = project.visitors?.((count) => {
    others = count;
  });
  leave?.();
  return others;
};

/**
 * Deletes a project (a folder outside the library is only forgotten). The
 * open one gives way to another first, or to a new empty one.
 */
export const deleteProject = async (ref: ProjectRef): Promise<void> => {
  const { project } = useApp.getState();
  const isOpen = project?.ref.id === ref.id;
  // Refused before this tab gives way to another project, not after.
  if (isOpen && othersOn(project) > 0) {
    throw new KnownProblemError("open-in-tab");
  }
  if (isOpen && !(await mayLeaveProject())) {
    return;
  }
  if (useApp.getState().blankId === ref.id) {
    // Deleted on purpose, not given way to.
    setBlank(null);
  }
  if (isOpen) {
    await openSomeProject({ except: ref.id });
  }
  await dropProject(ref);
  await refreshProjects();
};

/**
 * Puts a draft's actions on top of the stored tree for every view. The
 * stored tree itself did not change, so it is not built again, and a draft
 * without actions shows it as it is.
 */
const showDraft = (draft: readonly DraftAction[] | null): void => {
  useApp.setState((state) => ({
    ...(state.rows && state.stored
      ? snapshotsOf(state.rows, draft, state.stored)
      : {}),
    draft,
  }));
};

/**
 * Runs one undoable user action: collects statements, commits them
 * atomically and refreshes the snapshot.
 *
 * While an edit page is open (`beginDraft`), nothing is stored: the action
 * joins the page's draft and only shows in the snapshot, until the page
 * saves everything in one step (`saveDraft`) or drops it (`endDraft`).
 */
export const mutate = async <T>(build: (tx: Tx) => T): Promise<T> => {
  const { draft } = useApp.getState();
  if (draft) {
    const { action, result } = recordAction(build, Date.now());
    if (action.ops.length > 0) {
      changeDraft(draft, [...draft, action]);
      takenIn.push(...filesTakenIn([action]));
    }
    return result;
  }
  const result = await requireStore().write(build);
  await refresh();
  return result;
};

/**
 * `mutate` for hundreds of records at once: the search index is built anew
 * after it, which is much faster than taking each record out of it and in
 * again.
 */
export const mutateMany = async (build: (tx: Tx) => void): Promise<void> => {
  if (isDrafting()) {
    await mutate(build);
    return;
  }
  const store = requireStore();
  await whileOpen(async () => {
    await store.write(build, { reindex: false });
    try {
      await store.rebuildSearchIndex();
    } finally {
      // It is stored already, so the app shows it.
      await refresh();
    }
  });
};

/**
 * `mutate` for the designs kept in Gestalten and nothing else: one step in
 * the history like any other, but the tree is not read again.
 */
export const mutateDesigns = async <T>(build: (tx: Tx) => T): Promise<T> => {
  const store = requireStore();
  const result = await store.write(build);
  const [designs, depths] = await Promise.all([
    store.designs(),
    depthsOf(store),
  ]);
  useApp.setState((state) =>
    state.store === store
      ? { designs, ...depths, revision: state.revision + 1 }
      : {}
  );
  return result;
};

/** The small pictures of the kept designs, by the design. */
export const designPreviews = async (): Promise<
  ReadonlyMap<string, string | null>
> => await requireStore().designPreviews();

/** Shows the draft's new list of actions as a step Cmd/Ctrl+Z can undo. */
const changeDraft = (
  before: readonly DraftAction[],
  after: readonly DraftAction[]
): void => {
  const step: DraftStep<readonly DraftAction[]> = {
    key: null,
    redo: () => {
      showDraft(step.states.after);
    },
    states: { after, before },
    undo: () => {
      showDraft(step.states.before);
    },
  };
  showDraft(after);
  recordStep(step);
};

/**
 * The files the open draft took in, also those an undo or a removal took
 * out of it again: their bytes stay until the draft ends, so a step can
 * bring them back, and then go unless a stored row names them.
 */
let takenIn: MediaFileRef[] = [];

let draftsOpened = 0;

/** Opens the draft of an edit page. From here on `mutate` stores nothing. */
export const beginDraft = (): void => {
  if (!useApp.getState().draft) {
    draftsOpened += 1;
    forgetSteps();
    takenIn = [];
    showDraft([]);
  }
};

/**
 * Names the draft that is open, `null` without one. Work that takes a
 * while (reading a file in) asks before and after: when the answer has
 * changed, the page it worked for is gone and its result has no place.
 */
export const draftSession = (): number | null =>
  useApp.getState().draft ? draftsOpened : null;

/** The files a draft took in: their bytes are kept before their rows. */
const filesTakenIn = (draft: readonly DraftAction[]): MediaFileRef[] =>
  draft.flatMap((action) =>
    action.ops.flatMap((op) =>
      op.op === "insert" && op.table === mediaItems
        ? [
            {
              extension: String(op.values.fileExtension),
              sha256: String(op.values.sha256),
            },
          ]
        : []
    )
  );

let droppingFiles: Promise<void> = Promise.resolve();

/**
 * Removes the bytes of files whose rows a draft will not write, once
 * whatever is being removed already is gone.
 */
const dropFiles = async (
  taken: readonly MediaFileRef[],
  after: Promise<void>
): Promise<void> => {
  await after;
  const { project, store } = useApp.getState();
  if (project && store) {
    try {
      await pruneOrphanMedia({ files: project.media, store }, taken);
    } catch {
      // The bytes stay until the next file is deleted; nothing shows them.
    }
  }
};

/**
 * Resolves once the files a draft let go of are gone. Whoever takes a
 * file in waits for it, so the same file added again keeps its bytes.
 */
export const filesSettled = async (): Promise<void> => {
  await droppingFiles;
};

/** Removes the bytes of files that were kept for rows nobody will write. */
export const dropFilesTakenIn = (taken: readonly MediaFileRef[]): void => {
  if (taken.length > 0) {
    droppingFiles = dropFiles(taken, droppingFiles);
  }
};

let arriving: Promise<void> = Promise.resolve();

// Whoever started the work reports its failure; here it only has to end.
const afterBoth = async (
  before: Promise<void>,
  work: Promise<unknown>
): Promise<void> => {
  await Promise.allSettled([before, work]);
};

/** Makes Save wait for files that are still being read in (`filesArrived`). */
export const whileFilesArrive = async <T>(work: Promise<T>): Promise<T> => {
  arriving = afterBoth(arriving, work);
  return await work;
};

/**
 * Resolves once no file is being read in any more. A page waits for it
 * before it saves, so a file picked just before Save is part of what is
 * stored.
 */
export const filesArrived = async (): Promise<void> => {
  let seen: Promise<void>;
  do {
    seen = arriving;
    await seen;
  } while (seen !== arriving);
};

/** Closes the draft and drops whatever it still holds. */
export const endDraft = (): void => {
  const { draft } = useApp.getState();
  if (draft) {
    showDraft(null);
    forgetSteps();
    dropFilesTakenIn([
      ...new Map(takenIn.map((file) => [file.sha256, file])).values(),
    ]);
    takenIn = [];
  }
};

/**
 * Lets go of a file the open draft took in, after it was taken off the
 * page again: with nothing left that shows it, Save must not store it.
 * The draft forgets the file and the links it gave it, and its bytes go.
 * A file that was stored before, or that the draft still links, stays.
 */
export const letGoOfFile = (mediaId: string): void => {
  const { draft, draftDiff, snapshot } = useApp.getState();
  const item = snapshot?.media.get(mediaId);
  const linked = (snapshot?.mediaLinksByMedia.get(mediaId) ?? []).length > 0;
  if (!(draft && item && draftDiff.added.has(mediaId)) || linked) {
    return;
  }
  const after = withoutAdded(draft, mediaId);
  // It ends what was just done to the file, so it is part of that step.
  const top = lastStep();
  if (top?.key === null && top.states.after === draft) {
    top.states = { ...top.states, after };
    showDraft(after);
  } else {
    changeDraft(draft, after);
  }
};

/** True while Save stores the draft: its steps are being written. */
let saving = false;

/**
 * Stores the open draft as one undoable step: its actions in the order
 * they happened, then whatever `write` adds (the fields of the page).
 * Resolves to what `write` returns.
 *
 * An action that joins the draft while this is writing is not part of the
 * step. It stays in the draft and is stored right after, in a step of its
 * own, so the page can leave without losing it.
 */
export const saveDraft = async <T = void>(
  write?: (tx: Tx) => T
): Promise<T | undefined> => {
  if (!isDrafting()) {
    // Its page is gone, and with it what it wanted to store.
    throw new Error("No draft is open");
  }
  let result: T | undefined;
  let fields = write;
  saving = true;
  try {
    do {
      const actions = useApp.getState().draft ?? [];
      const also = fields;
      fields = undefined;
      const written = await requireStore().write((tx) => {
        replayActions(tx, actions);
        return also?.(tx);
      });
      result ??= written;
      const stored = new Set(actions);
      useApp.setState((state) => ({
        draft: state.draft?.filter((action) => !stored.has(action)) ?? null,
      }));
      await refresh();
    } while ((useApp.getState().draft ?? []).length > 0);
  } finally {
    saving = false;
  }
  // What was stored is one step of the change history now.
  forgetSteps();
  return result;
};

/** Takes one action of the open draft back, e.g. to restore a removed row. */
export const takeBack = (actionId: string): void => {
  const { draft } = useApp.getState();
  // Several rows taken off in one step each offer it back: once is enough.
  if (draft?.some((action) => action.id === actionId)) {
    changeDraft(
      draft,
      draft.filter((action) => action.id !== actionId)
    );
  }
};

/** Whether a record is there only in the open draft: Save creates it. */
export const waitsForSave = (id: string): boolean =>
  useApp.getState().draftDiff.added.has(id);

/** Whether an edit page holds what `mutate` writes. */
export const isDrafting = (): boolean => useApp.getState().draft !== null;

/**
 * The store for what is written at once and cannot wait in a draft: the
 * history and the project's own settings. Not while an edit page is open,
 * where Save is the only thing that writes.
 */
const storeAtOnce = (what: string): TreeStore => {
  if (isDrafting()) {
    throw new DraftUnsupportedError(what);
  }
  return requireStore();
};

/** The stands the open project keeps, as stored now (D-115). */
export const storedMergeBases = async (): Promise<MergeBase[]> =>
  await storedBases(requireStore());

/**
 * A file to merge as a GEDCOM file or GEDZIP: a `.urahn` file is turned
 * into the GEDZIP its tree makes once, every other family file stays.
 */
const asFamilyFile = async (file: PickedFile): Promise<PickedFile> => {
  if (!isArchiveFile(file)) {
    requireGenealogyFile(file);
    return file;
  }
  try {
    return {
      bytes: await urahnArchiveAsGedzip(requirePlatform(), file.bytes),
      name: file.name,
    };
  } catch (error) {
    throw asUnreadable(error, file);
  }
};

/**
 * A family file read to be merged into the open tree; nothing is stored.
 * `family` is what `mergeFile` takes later.
 */
export const readToMerge = async (
  file: PickedFile
): Promise<{ family: PickedFile; incoming: IncomingTree }> => {
  const family = await asFamilyFile(file);
  const incoming = await readIncoming(null, family.bytes, {
    fileName: family.name,
    now: Date.now(),
  });
  return { family, incoming };
};

/** What merging a file wrote, and which steps of the history it was. */
export interface MergedFile {
  plan: MergePlan;
  /** Newest first: the merge itself, then the files of a GEDZIP, if any. */
  steps: string[];
}

/**
 * Merges a family file into the open tree as one step of the change
 * history (D-106). The file is read again, now keeping the files of a
 * GEDZIP, and `choose` pairs it with the tree as it was before.
 * Not while an edit page is open, whose Save is the only thing that writes.
 */
export const mergeFile = async (
  family: PickedFile,
  choose: (here: TreeSnapshot, incoming: IncomingTree) => MergeOptions
): Promise<MergedFile | null> => {
  const store = storeAtOnce("Merging a file");
  const { project } = useApp.getState();
  if (!project) {
    return null;
  }
  const work = async (): Promise<MergedFile> => {
    const [before = null] = await store.stepsAfter(null);
    // Read before the file's media are stored: what is said of an item goes
    // by whether it was here already.
    const here = await store.snapshot();
    const incoming = await readIncoming(
      {
        derivatives: requirePlatform().derivatives,
        files: project.media,
        store,
      },
      family.bytes,
      { fileName: family.name, now: Date.now() }
    );
    const plan = planMerge(here, incoming, choose(here, incoming));
    // The index is built anew after it, as after an import.
    await store.write(
      (tx) => {
        writeMerge(tx, plan);
      },
      { reindex: false }
    );
    await store.rebuildSearchIndex();
    const steps = await store.stepsAfter(before);
    await refresh();
    return { plan, steps };
  };
  return await whileOpen(async () => await asLongWork(work));
};

/**
 * Every step through the change history waits for the one before, from the
 * keys as from a button: so what it says it took back is what it took back.
 */
const stepInTurn = createQueue();

/**
 * Takes a merged file back, with the files it brought, as long as nothing
 * was changed since. False when something was.
 */
export const undoMerge = async (steps: readonly string[]): Promise<boolean> =>
  steps.length === 0 ||
  (await stepInTurn(async () => {
    const store = storeToStep("Undo");
    const [newest, ...older] = await store.stepsAfter(null);
    if (newest !== steps[0]) {
      return false;
    }
    // The oldest of its steps may have left the history (`HISTORY_KEEP`).
    await store.undo(1 + older.filter((step) => steps.includes(step)).length);
    await refresh();
    return true;
  }));

/** Whether what a merge wrote is still in the open tree. */
export const mergeStands = async ([
  step,
]: readonly string[]): Promise<boolean> =>
  step === undefined || (await requireStore().isInEffect(step));

/**
 * Whether an edit page holds work of its own: an action in its draft or a
 * changed field. A page nothing was done on yet does not stand in front of
 * what is stored: the change history may still step under it, which is
 * how the page that was saved on the way there is taken back (D-130).
 */
export const holdsDraftWork = (): boolean => {
  const { draft } = useApp.getState();
  if (draft === null) {
    return false;
  }
  // Steps that were taken back are work too: they can still be redone.
  const steps = stepCounts();
  return draft.length > 0 || steps.back > 0 || steps.forward > 0;
};

/** The store for a step of the change history; not under a page's work. */
const storeToStep = (what: string): TreeStore => {
  if (holdsDraftWork()) {
    throw new DraftUnsupportedError(what);
  }
  return requireStore();
};

export const undo = async (): Promise<boolean> =>
  await stepInTurn(async () => {
    const undone = await storeToStep("Undo").undo();
    if (undone) {
      await refresh();
    }
    return undone;
  });

export const redo = async (): Promise<boolean> =>
  await stepInTurn(async () => {
    const redone = await storeToStep("Redo").redo();
    if (redone) {
      await refresh();
    }
    return redone;
  });

/** What Cmd/Ctrl+Z or Shift+Cmd/Ctrl+Z went back or forward over. */
export type Stepped =
  | { kind: "draft" }
  | { kind: "stored"; entry: ChangeEntry | null };

const stepOnce = async (
  direction: "undo" | "redo"
): Promise<Stepped | null> => {
  if (isDrafting()) {
    if (saving) {
      return { kind: "draft" };
    }
    const stepped = direction === "undo" ? stepBack() : stepForward();
    if (stepped) {
      return { kind: "draft" };
    }
    if (holdsDraftWork()) {
      return null;
    }
    // Nothing was done on this page yet: the keys reach what was stored
    // before it, the page that was saved on the way here.
  }
  const store = requireStore();
  const left =
    direction === "undo"
      ? await store.undoDepth(openedAt)
      : await store.redoDepth(openedAt);
  if (left === 0) {
    return null;
  }
  // Newest first: undone actions on top, the oldest of them is redone next,
  // and the one below them is undone next.
  const entries = await store.history((await store.redoDepth()) + 1);
  const entry =
    direction === "undo"
      ? entries.find((candidate) => !candidate.undone)
      : entries.findLast((candidate) => candidate.undone);
  if (holdsDraftWork()) {
    // An edit page was changed meanwhile: nothing is stored under what
    // it holds.
    return { kind: "draft" };
  }
  const moved = direction === "undo" ? await store.undo() : await store.redo();
  if (!moved) {
    return null;
  }
  await refresh();
  return { entry: entry ?? null, kind: "stored" };
};

/**
 * Cmd/Ctrl+Z and Shift+Cmd/Ctrl+Z: on an edit page a step of its draft,
 * elsewhere a stored change, but only one made or undone since the project
 * was opened; older ones are in the change history. `null` when there was
 * nothing to step over.
 */
export const stepRecent = async (
  direction: "undo" | "redo"
): Promise<Stepped | null> =>
  await stepInTurn(async () => await stepOnce(direction));

/** How many steps in effect the list of the change history shows. */
const HISTORY_LENGTH = 40;

/**
 * The change history as its list shows it, newest first: every undone step,
 * since the way to one is counted through all below it, then the latest
 * ones in effect.
 */
export const recentHistory = async (store: TreeStore): Promise<ChangeEntry[]> =>
  await store.history((await store.redoDepth()) + HISTORY_LENGTH);

/**
 * Jumps to the state right before (`undo`) or right after (`redo`) an action
 * of the change history by stepping through everything in between. `steps`
 * was counted in a list read at `revision`: once the tree has gone on (the
 * second press of a double click), it leads somewhere else, and nothing
 * happens.
 */
export const stepHistory = async (
  direction: "undo" | "redo",
  steps: number,
  revision: number
): Promise<void> => {
  await stepInTurn(async () => {
    const store = storeAtOnce("The change history");
    if (useApp.getState().revision !== revision) {
      return;
    }
    for (let step = 0; step < steps; step += 1) {
      const moved =
        direction === "undo" ? await store.undo() : await store.redo();
      if (!moved) {
        break;
      }
    }
    await refresh();
  });
};

/**
 * Whether the names an import split into particle and name ("von" and
 * "Siemens") stay that way. Asked for by the summary of the import, so
 * there is no draft it could pass by.
 */
export const splitImportedSurnames = async (
  nameIds: readonly string[],
  split: boolean
): Promise<void> => {
  await setSurnamePrefixSplit(
    storeAtOnce("Changing how an import read surnames"),
    nameIds,
    split
  );
  await refresh();
};

export const setTreeRoot = (personId: string | null): void => {
  useApp.setState({ treeRootId: personId });
};

/**
 * Calls records different from each other, or takes that back. Kept in the
 * project, so the answer goes along with its file; nothing in the genealogy
 * changes with it, so it is no step to undo.
 */
export const keepApart = async (
  ids: readonly string[],
  apart: boolean
): Promise<void> => {
  const { stored } = useApp.getState();
  if (!stored) {
    return;
  }
  await storeAtOnce("Calling records different").write(
    (tx) => {
      setKeptApart(tx, stored, ids, apart);
    },
    { log: false }
  );
  await refresh();
};

export const setHomePerson = async (personId: string): Promise<void> => {
  await storeAtOnce("Setting the home person").write(
    (tx) => {
      tx.setMeta(META_KEYS.homePersonId, personId);
    },
    { log: false }
  );
  await refresh();
};

/**
 * Renames the open project at once, also while an edit page is open: the
 * name belongs to no record, and the draft stays on top of it.
 */
export const renameProject = async (name: string): Promise<void> => {
  const { project } = useApp.getState();
  // A name of its own marks an empty project as one the user keeps.
  keepProject();
  await requireStore().write(
    (tx) => {
      tx.setMeta(META_KEYS.name, name);
    },
    { log: false }
  );
  await refresh();
  if (project) {
    rememberName(project.ref.id, name);
    await refreshProjects();
  }
};

export const projectName = (state: AppState): string =>
  state.snapshot?.meta.get(META_KEYS.name) ?? state.project?.ref.name ?? "";

const safeFileName = (name: string): string =>
  name.replaceAll(/[\\/:*?"<>|]+/gu, " ").trim() || "Urahn";

export type ExportKind = "urahn" | "gedcom-7.0" | "gedcom-5.5.1" | "gedzip";

const EXPORT_EXTENSION: Record<ExportKind, string> = {
  "gedcom-5.5.1": "ged",
  "gedcom-7.0": "ged",
  gedzip: "gdz",
  urahn: URAHN_ARCHIVE_EXTENSION,
};

/** The name an export of this kind is offered under, e.g. "Lindner.ged". */
export const exportFileName = (project: string, kind: ExportKind): string =>
  `${safeFileName(project)}.${EXPORT_EXTENSION[kind]}`;

const TWO_DIGITS = 2;

/** The day as the user's clock has it, e.g. "2026-12-03". */
const localDay = (time: number): string => {
  const date = new Date(time);
  const month = String(date.getMonth() + 1).padStart(TWO_DIGITS, "0");
  const day = String(date.getDate()).padStart(TWO_DIGITS, "0");
  return `${date.getFullYear()}-${month}-${day}`;
};

/**
 * The name a backup is offered under beside a project file of its own,
 * e.g. "Lindner 2026-12-03.urahn": it must not be mistaken for that file,
 * nor be saved over it.
 */
export const datedBackupName = (project: string, time: number): string =>
  exportFileName(`${project} ${localDay(time)}`, "urahn");

export interface ExportOptions {
  /** The family file, where it was written already (`fileWithoutLiving`). */
  written?: GedcomExport;
  excludeLiving?: boolean;
  /**
   * A project file to pass on: without deleted records, the change
   * history and media nothing uses (`exportUrahnArchive`).
   */
  forSharing?: boolean;
  /** Offered instead of the usual name of the export. */
  fileName?: string;
}

const GEDCOM_VERSION: Record<Exclude<ExportKind, "urahn">, GedcomVersion> = {
  "gedcom-5.5.1": "5.5.1",
  "gedcom-7.0": "7.0",
  gedzip: "7.0",
};

/**
 * The stand a family file of the whole tree is (D-115): the project keeps
 * its fingerprints, so the file that comes back from it is merged three
 * ways. Not for a file without the living, and not while an edit page is
 * open, whose changes the file would carry but the project not yet.
 */
const standOfExport = async (
  options: ExportOptions
): Promise<FileStand | undefined> =>
  options.excludeLiving || isDrafting()
    ? undefined
    : await exportStand(requireStore());

interface BuiltExport {
  name: string;
  bytes: Uint8Array;
  mimeType: string;
  /** The stand the file is, kept once it is saved; and the tree it is of. */
  stand?: { stand: FileStand; snapshot: TreeSnapshot };
}

const buildExport = async (
  kind: ExportKind,
  options: ExportOptions
): Promise<BuiltExport> => {
  const state = useApp.getState();
  const { project, snapshot } = state;
  if (!project || !snapshot) {
    throw new Error("No project is open");
  }
  const name = options.fileName ?? exportFileName(projectName(state), kind);
  if (kind === "urahn") {
    return {
      bytes: await exportUrahnArchive({
        db: project.db,
        sharingCopies: options.forSharing ? requirePlatform() : undefined,
        media: project.media,
        name: projectName(state),
      }),
      mimeType: URAHN_ARCHIVE_MIME,
      name,
    };
  }
  const stand = await standOfExport(options);
  const kept = stand ? { stand, snapshot } : undefined;
  const written =
    options.written ??
    exportGedcom(snapshot, {
      excludeLiving: options.excludeLiving,
      stand,
      version: GEDCOM_VERSION[kind],
    });
  if (kind === "gedzip") {
    return {
      bytes: await packGedzip(written, project.media),
      mimeType: "application/zip",
      name,
      stand: kept,
    };
  }
  return {
    bytes: written.bytes,
    mimeType: "text/vnd.familysearch.gedcom",
    name,
    stand: kept,
  };
};

/**
 * The family file as it is without the living, to look at before it is
 * saved: its `tellingTitles` still name somebody the file leaves out.
 */
export const fileWithoutLiving = (
  kind: Exclude<ExportKind, "urahn">
): GedcomExport | undefined => {
  const { snapshot } = useApp.getState();
  return snapshot
    ? exportGedcom(snapshot, {
        excludeLiving: true,
        version: GEDCOM_VERSION[kind],
      })
    : undefined;
};

/** The open project as one project file (`.urahn`): data, media, history. */
export const projectFileBytes = async (): Promise<Uint8Array> => {
  const { bytes } = await buildExport("urahn", {});
  return bytes;
};

/** A project with the stored state and the media of another, not opened yet. */
const copyOf = async (
  { db, media }: OpenProject,
  name: string
): Promise<OpenProject> => {
  const platform = requirePlatform();
  const copy = await platform.importProject(name, await db.exportBytes());
  try {
    // One after the other: only one photo or film is held in memory.
    for (const ref of await media.list()) {
      const bytes = await media.get(ref);
      if (bytes) {
        await copy.media.put(ref, bytes);
      }
    }
  } catch (error) {
    await copy.db.close().catch(() => null);
    await platform.deleteProject(copy.ref).catch(() => null);
    throw error;
  }
  return copy;
};

/**
 * Copies the open project, media and change history included, and opens
 * the copy. It is a tree of its own from then on: with the tree id of the
 * original, a file of either would open whichever was used last. The caller
 * asks `mayLeaveProject`.
 */
export const duplicateProject = async (name: string): Promise<void> => {
  const { project: original } = useApp.getState();
  if (!original) {
    return;
  }
  // Also an empty one the app made itself: a copy is no reason to drop it.
  keepProject();
  const project = await whileBusy(
    "preparing",
    async () => await copyOf(original, name)
  );
  await activateNew(project, async (store) => {
    await store.write(
      (tx) => {
        tx.setMeta(META_KEYS.treeId, uuidv7());
        tx.setMeta(META_KEYS.name, name);
      },
      { log: false }
    );
  });
};

/** Exports the open project and hands the file to the user. */
export const exportProject = async (
  kind: ExportKind,
  options: ExportOptions = {}
): Promise<boolean> => {
  const store = requireStore();
  const { stand, ...file } = await whileBusy(
    "preparing",
    async () => await buildExport(kind, options)
  );
  const saved = await requirePlatform().files.saveFile(file);
  // Only a file that was saved is a stand a copy can grow from, and only of
  // the tree it was made of: another project may be open by now.
  if (saved && stand && useApp.getState().store === store) {
    await keepStand(store, stand.stand, stand.snapshot, Date.now());
  }
  return saved;
};

/** The loaded snapshot. Only call inside the project shell. */
export const useSnapshot = (): TreeSnapshot => {
  const snapshot = useApp((state) => state.snapshot);
  if (!snapshot) {
    throw new Error("useSnapshot() needs an open project");
  }
  return snapshot;
};

/** The tree as it is stored, without what an open edit page has changed. */
export const useStoredSnapshot = (): TreeSnapshot => {
  const stored = useApp((state) => state.stored);
  if (!stored) {
    throw new Error("useStoredSnapshot() needs an open project");
  }
  return stored;
};

/** What the open edit page will add, change and remove once it saves. */
export const useDraftDiff = (): DraftDiff => useApp((state) => state.draftDiff);

export const useTreeStore = (): TreeStore => {
  const store = useApp((state) => state.store);
  if (!store) {
    throw new Error("useTreeStore() needs an open project");
  }
  return store;
};

export const useOpenProject = (): OpenProject => {
  const project = useApp((state) => state.project);
  if (!project) {
    throw new Error("useOpenProject() needs an open project");
  }
  return project;
};

export const usePlatform = (): UrahnPlatform => {
  const platform = useApp((state) => state.platform);
  if (!platform) {
    throw new Error("usePlatform() needs an initialised app");
  }
  return platform;
};
