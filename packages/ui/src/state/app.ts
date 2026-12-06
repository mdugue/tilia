import { createLocalStorage } from "@ui-sdk/core";
import {
  applyActions,
  buildSnapshot,
  createDemoTree,
  diffRows,
  DraftUnsupportedError,
  createLargeDemoTree,
  DEMO_PROJECT_NAME,
  exportGedcom,
  exportGedzip,
  exportUrahnArchive,
  importGedcom,
  setSurnamePrefixSplit,
  importGedzip,
  importUrahnArchive,
  LARGE_DEMO_PROJECT_NAME,
  isGedzip,
  isGenealogyFile,
  KnownProblemError,
  mediaItems,
  META_KEYS,
  NO_DIFF,
  openTreeStore,
  pruneOrphanMedia,
  recordAction,
  replayActions,
  URAHN_ARCHIVE_EXTENSION,
  UrahnArchiveError,
  URAHN_ARCHIVE_MIME,
  UnsupportedFileTypeError,
  withoutAdded,
} from "@urahn/core";
import type {
  ChangeEntry,
  DraftAction,
  DraftDiff,
  GedcomImportReport,
  GedcomVersion,
  MediaFileRef,
  OpenProject,
  PickedFile,
  ProjectRef,
  UrahnPlatform,
  TreeRows,
  TreeSnapshot,
  TreeStore,
  Tx,
} from "@urahn/core";
import { create } from "zustand";

import { resetListPlaces } from "../components/data-table/use-list-virtualizer";
import { i18n } from "../i18n";
import { asLongWork } from "../lib/long-work";
import { resetScrollPlaces } from "../lib/scroll-place";
import {
  forgetSteps,
  lastStep,
  recordStep,
  stepBack,
  stepForward,
} from "./draft-steps";
import type { DraftStep } from "./draft-steps";
import { loadHistory } from "./history";
import { resetLists } from "./lists";
import { useMorphSources } from "./morph-sources";
import { navigate, resetSections } from "./router";

export type AppPhase = "start" | "opening" | "ready";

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
  /** What Cmd/Ctrl+Z may undo: what was done since the project was opened. */
  undoSinceOpen: number;
  /** What Shift+Cmd/Ctrl+Z may redo: what was undone since then. */
  redoSinceOpen: number;
  /**
   * Root person of the tree views (graph, ancestor charts). It is its own
   * piece of state: opening a person elsewhere never changes it, only an
   * explicit "show in tree" / "make root" action does.
   */
  treeRootId: string | null;
  /** Result of the most recent GEDCOM import, for the summary dialog. */
  lastImport: GedcomImportReport | null;
}

export const useApp = create<AppState>(() => ({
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
  redoSinceOpen: 0,
  undoDepth: 0,
  undoSinceOpen: 0,
}));

/** When the open project was opened; the keys undo nothing older. */
let openedAt = 0;

/** The depths of the change history, all and since the project opened. */
const depthsOf = async (store: TreeStore) => {
  const [undoDepth, redoDepth, undoSinceOpen, redoSinceOpen] =
    await Promise.all([
      store.undoDepth(),
      store.redoDepth(),
      store.undoDepth(openedAt),
      store.redoDepth(openedAt),
    ]);
  return { redoDepth, redoSinceOpen, undoDepth, undoSinceOpen };
};

const TREE_ROOT_KEY_PREFIX = "tilia.focus.";
const treeRootOf = (projectId: string) =>
  createLocalStorage(TREE_ROOT_KEY_PREFIX + projectId);
const lastProject = createLocalStorage("tilia.lastProject");
const EXTENSION = /\.[^.]+$/u;
export const IMPORT_EXTENSIONS = [URAHN_ARCHIVE_EXTENSION, "ged", "gdz", "zip"];

const requirePlatform = (): UrahnPlatform => {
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

export const refreshProjects = async (): Promise<void> => {
  const projects = await requirePlatform().listProjects();
  useApp.setState({ projects });
};

/** The stored tree and, with a draft's actions, the tree the views show. */
const snapshotsOf = (
  rows: TreeRows,
  draft: readonly DraftAction[] | null,
  stored: TreeSnapshot = buildSnapshot(rows)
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
    snapshot: buildSnapshot(shown),
    stored,
  };
};

/** Reloads the snapshot after a write. An open draft stays on top of it. */
export const refresh = async (): Promise<void> => {
  const store = requireStore();
  const [rows, depths] = await Promise.all([store.rows(), depthsOf(store)]);
  useApp.setState((state) => ({
    ...snapshotsOf(rows, state.draft),
    ...depths,
    revision: state.revision + 1,
  }));
};

const pickTreeRoot = (
  snapshot: TreeSnapshot,
  projectId: string
): string | null => {
  const saved = treeRootOf(projectId).get();
  const home = snapshot.meta.get(META_KEYS.homePersonId);
  for (const candidate of [saved, home]) {
    if (candidate && snapshot.persons.has(candidate)) {
      return candidate;
    }
  }
  const [first] = snapshot.persons.keys();
  return first ?? null;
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

const settleProject = async (): Promise<void> => {
  await Promise.all(
    [...closing].map(async (settle) => {
      await settle();
    })
  );
};

const activate = async (
  project: OpenProject,
  prepare?: (store: TreeStore) => Promise<void>
): Promise<void> => {
  const previous = useApp.getState().project;
  if (previous) {
    await settleProject();
  }
  useApp.setState({ phase: "opening" });
  try {
    const store = await openTreeStore(project.db, { name: project.ref.name });
    await prepare?.(store);
    openedAt = Date.now();
    const [rows, depths] = await Promise.all([store.rows(), depthsOf(store)]);
    const snapshots = snapshotsOf(rows, null);
    useApp.setState((state) => ({
      ...snapshots,
      draft: null,
      treeRootId: pickTreeRoot(snapshots.stored, project.ref.id),
      phase: "ready",
      project,
      ...depths,
      revision: state.revision + 1,
      store,
    }));
  } catch (error) {
    await project.db.close().catch(() => null);
    useApp.setState({ phase: previous ? "ready" : "start" });
    throw error;
  }
  resetSections();
  resetListPlaces();
  resetScrollPlaces();
  useMorphSources.setState({}, true);
  resetLists();
  loadHistory(project.ref.id);
  if (previous && previous.db !== project.db) {
    // Switching projects (e.g. from the native menu): release the old one.
    await previous.db.close().catch(() => null);
  }
  lastProject.set(project.ref.id);
  await refreshProjects();
};

/** Reopens the project that was open when the app was last left. */
const restoreLastProject = async (): Promise<void> => {
  const lastId = lastProject.get();
  const ref = useApp.getState().projects.find((entry) => entry.id === lastId);
  if (!ref) {
    return;
  }
  try {
    await activate(await requirePlatform().openProject(ref));
  } catch {
    // E.g. a folder whose permission lapsed: fall back to the start screen.
    lastProject.remove();
  }
};

export const initApp = async (platform: UrahnPlatform): Promise<void> => {
  useApp.setState({ platform });
  await refreshProjects();
  await restoreLastProject();
};

export const openProject = async (ref: ProjectRef): Promise<void> => {
  await activate(await requirePlatform().openProject(ref));
};

export const createProject = async (name: string): Promise<void> => {
  await activate(await requirePlatform().createProject(name));
  navigate({ view: "overview" }, { replace: true });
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
): Promise<void> => {
  const platform = requirePlatform();
  const large = kind === "large";
  const project = await platform.createProject(
    large ? LARGE_DEMO_PROJECT_NAME : DEMO_PROJECT_NAME
  );
  const { demoPortraitProvider } = await import("../demo-portraits/provider");
  await activate(project, async (store) => {
    const options = {
      derivatives: platform.derivatives,
      files: project.media,
      onProgress,
      portraits: demoPortraitProvider(),
    };
    await (large
      ? createLargeDemoTree(store, options)
      : createDemoTree(store, options));
  });
  navigate({ view: "overview" }, { force: true, replace: true });
};

export const openFolder = async (mode: "open" | "create"): Promise<boolean> => {
  const project = await requirePlatform().openFolder?.(mode);
  if (!project) {
    return false;
  }
  await activate(project);
  navigate({ view: "overview" }, { replace: true });
  return true;
};

const extensionOfFile = (name: string): string =>
  name.toLowerCase().split(".").at(-1) ?? "";

/**
 * Opens a project that was just made for a file. If that fails, the
 * project goes again, so a file that cannot be read leaves nothing behind.
 */
const activateNew = async (
  project: OpenProject,
  prepare?: (store: TreeStore) => Promise<void>
): Promise<void> => {
  try {
    await activate(project, prepare);
  } catch (error) {
    await requirePlatform()
      .deleteProject(project.ref)
      .catch(() => null);
    await refreshProjects().catch(() => null);
    throw error;
  }
};

const importGenealogyFile = async (file: PickedFile): Promise<void> => {
  // The GEDCOM reader refuses nothing, so it is asked first whether this is
  // a family file at all: a picture would become an empty project.
  if (!isGenealogyFile(file.bytes)) {
    throw new KnownProblemError("not-family-file", {
      params: { name: file.name },
    });
  }
  const platform = requirePlatform();
  const name = file.name.replace(EXTENSION, "");
  const project = await platform.createProject(name);
  await activateNew(project, async (store) => {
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
    useApp.setState({ lastImport: report });
  });
};

const importAsProject = async (file: PickedFile): Promise<void> => {
  if (extensionOfFile(file.name) !== URAHN_ARCHIVE_EXTENSION) {
    await importGenealogyFile(file);
    return;
  }
  try {
    await activateNew(await importUrahnArchive(requirePlatform(), file.bytes));
  } catch (error) {
    // What the archive itself lacks is a damaged file; the rest is not.
    throw error instanceof UrahnArchiveError
      ? new KnownProblemError("unreadable-file", {
          cause: error,
          params: { name: file.name },
        })
      : error;
  }
};

/** Imports a `.urahn`, `.ged` or `.gdz` file as a new project and opens it. */
export const importFile = async (file: PickedFile): Promise<void> => {
  await asLongWork(
    async () => {
      await importAsProject(file);
    },
    () => ({ body: file.name, title: i18n.t("transfer:report.title") })
  );
  navigate({ view: "overview" }, { replace: true });
};

const pickImportFile = async (): Promise<PickedFile[]> => {
  try {
    return await requirePlatform().files.pickFile({
      extensions: IMPORT_EXTENSIONS,
    });
  } catch (error) {
    if (error instanceof UnsupportedFileTypeError) {
      const [name = ""] = error.fileNames;
      throw new KnownProblemError("not-family-file", { params: { name } });
    }
    throw error;
  }
};

/** Lets the user choose a file to import. False when cancelled. */
export const pickAndImport = async (): Promise<boolean> => {
  const [file] = await pickImportFile();
  if (!file) {
    return false;
  }
  await importFile(file);
  return true;
};

export const closeProject = async (): Promise<void> => {
  await settleProject();
  const { project } = useApp.getState();
  lastProject.remove();
  resetSections();
  resetListPlaces();
  resetScrollPlaces();
  useMorphSources.setState({}, true);
  resetLists();
  loadHistory(null);
  useApp.setState({
    treeRootId: null,
    lastImport: null,
    phase: "start",
    draft: null,
    draftDiff: NO_DIFF,
    project: null,
    rows: null,
    snapshot: null,
    redoDepth: 0,
    redoSinceOpen: 0,
    store: null,
    stored: null,
    undoDepth: 0,
    undoSinceOpen: 0,
  });
  await project?.db.close();
  navigate({ view: "overview" }, { replace: true });
  await refreshProjects();
};

export const deleteProject = async (ref: ProjectRef): Promise<void> => {
  await requirePlatform().deleteProject(ref);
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

/** The two lists of actions a step of the draft goes between. */
const listSteps = new WeakMap<
  DraftStep,
  { before: readonly DraftAction[]; after: readonly DraftAction[] }
>();

/** Shows the draft's new list of actions as a step Cmd/Ctrl+Z can undo. */
const changeDraft = (
  before: readonly DraftAction[],
  after: readonly DraftAction[]
): void => {
  const lists = { after, before };
  const step: DraftStep = {
    key: null,
    redo: () => {
      showDraft(lists.after);
    },
    undo: () => {
      showDraft(lists.before);
    },
  };
  listSteps.set(step, lists);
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
  const lists = top ? listSteps.get(top) : undefined;
  if (lists?.after === draft) {
    lists.after = after;
    showDraft(after);
  } else {
    changeDraft(draft, after);
  }
};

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
  // What was stored is one step of the change history now.
  forgetSteps();
  return result;
};

/** Takes one action of the open draft back, e.g. to restore a removed row. */
export const takeBack = (actionId: string): void => {
  const { draft } = useApp.getState();
  if (draft) {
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

export const undo = async (): Promise<boolean> => {
  const undone = await storeAtOnce("Undo").undo();
  if (undone) {
    await refresh();
  }
  return undone;
};

export const redo = async (): Promise<boolean> => {
  const redone = await storeAtOnce("Redo").redo();
  if (redone) {
    await refresh();
  }
  return redone;
};

/** What Cmd/Ctrl+Z or Shift+Cmd/Ctrl+Z went back or forward over. */
export type Stepped =
  | { kind: "draft" }
  | { kind: "stored"; entry: ChangeEntry | null };

let stepping = false;

/**
 * Cmd/Ctrl+Z and Shift+Cmd/Ctrl+Z: on an edit page a step of its draft,
 * elsewhere a stored change, but only one made or undone since the project
 * was opened; older ones are in the change history. `null` when there was
 * nothing to step over.
 */
export const stepRecent = async (
  direction: "undo" | "redo"
): Promise<Stepped | null> => {
  if (isDrafting()) {
    const stepped = direction === "undo" ? stepBack() : stepForward();
    return stepped ? { kind: "draft" } : null;
  }
  // One press, one step, also while the last one is still being stored.
  if (stepping) {
    return null;
  }
  stepping = true;
  try {
    const store = requireStore();
    const left =
      direction === "undo"
        ? await store.undoDepth(openedAt)
        : await store.redoDepth(openedAt);
    if (left === 0) {
      return null;
    }
    const entries = await store.history();
    // Newest first: undone actions on top, the oldest of them is redone next.
    const entry =
      direction === "undo"
        ? entries.find((candidate) => !candidate.undone)
        : entries.findLast((candidate) => candidate.undone);
    const moved =
      direction === "undo" ? await store.undo() : await store.redo();
    if (!moved) {
      return null;
    }
    await refresh();
    return { entry: entry ?? null, kind: "stored" };
  } finally {
    stepping = false;
  }
};

/**
 * Jumps to the state right before (`undo`) or right after (`redo`) an action
 * of the change history by stepping through everything in between.
 */
export const stepHistory = async (
  direction: "undo" | "redo",
  steps: number
): Promise<void> => {
  const store = storeAtOnce("The change history");
  for (let step = 0; step < steps; step += 1) {
    const moved =
      direction === "undo" ? await store.undo() : await store.redo();
    if (!moved) {
      break;
    }
  }
  await refresh();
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

export const setTreeRoot = (personId: string): void => {
  const { project } = useApp.getState();
  if (project) {
    treeRootOf(project.ref.id).set(personId);
  }
  useApp.setState({ treeRootId: personId });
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

export const renameProject = async (name: string): Promise<void> => {
  await storeAtOnce("Renaming the project").write(
    (tx) => {
      tx.setMeta(META_KEYS.name, name);
    },
    { log: false }
  );
  await refresh();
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
  excludeLiving?: boolean;
  /** Offered instead of the usual name of the export. */
  fileName?: string;
}

const GEDCOM_VERSION: Record<"gedcom-7.0" | "gedcom-5.5.1", GedcomVersion> = {
  "gedcom-5.5.1": "5.5.1",
  "gedcom-7.0": "7.0",
};

const buildExport = async (
  kind: ExportKind,
  options: ExportOptions
): Promise<{ name: string; bytes: Uint8Array; mimeType: string }> => {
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
        media: project.media,
        name: projectName(state),
      }),
      mimeType: URAHN_ARCHIVE_MIME,
      name,
    };
  }
  if (kind === "gedzip") {
    return {
      bytes: await exportGedzip({ files: project.media, options, snapshot }),
      mimeType: "application/zip",
      name,
    };
  }
  const { bytes } = exportGedcom(snapshot, {
    ...options,
    version: GEDCOM_VERSION[kind],
  });
  return {
    bytes,
    mimeType: "text/vnd.familysearch.gedcom",
    name,
  };
};

/** The open project as one project file (`.urahn`): data, media, history. */
export const projectFileBytes = async (): Promise<Uint8Array> => {
  const { bytes } = await buildExport("urahn", {});
  return bytes;
};

/** Exports the open project and hands the file to the user. */
export const exportProject = async (
  kind: ExportKind,
  options: ExportOptions = {}
): Promise<boolean> => {
  const file = await buildExport(kind, options);
  return await requirePlatform().files.saveFile(file);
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
