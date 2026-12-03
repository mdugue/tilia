import type {
  LinkedFile,
  LinkedFileAdapter,
  LinkedFileWrite,
} from "@tilia/core";
import { create } from "zustand";

import { exportFileName, projectFileBytes, projectName, useApp } from "./app";
import { noteBackup, readBackupStatus } from "./backup";
import { storageKindOf } from "./storage";

/** What keeps the file on the computer from being renewed. */
export type LinkProblem = Exclude<LinkedFileWrite, "written">;

interface LinkState {
  /** The file the open project is kept in step with, if any. */
  file: LinkedFile | null;
  problem: LinkProblem | null;
  /** A stored change has not reached the file yet. */
  pending: boolean;
}

const UNLINKED: LinkState = { file: null, pending: false, problem: null };

export const useLinkedFile = create<LinkState>(() => UNLINKED);

/** A stored change waits this long for a next one before the file is renewed. */
const SETTLE_MS = 2000;

const adapter = (): LinkedFileAdapter | null =>
  useApp.getState().platform?.linkedFiles ?? null;

/**
 * Whether projects can be kept in a file on the computer here: where the
 * platform offers it and the browser keeps what the file is renewed from.
 */
export const useCanLinkFiles = (): boolean =>
  useApp(
    (state) =>
      state.platform?.linkedFiles !== undefined &&
      storageKindOf(state.platform) === "browser"
  );

const openProjectId = (): string | null =>
  useApp.getState().project?.ref.id ?? null;

const writeNow = async (force: boolean): Promise<void> => {
  const files = adapter();
  const projectId = openProjectId();
  const { file } = useLinkedFile.getState();
  if (!(files && projectId && file)) {
    return;
  }
  const outcome = await files.write(projectId, projectFileBytes, { force });
  if (openProjectId() !== projectId) {
    return;
  }
  if (outcome === "written") {
    noteBackup(projectId);
    useLinkedFile.setState({ problem: null });
    return;
  }
  useLinkedFile.setState({ problem: outcome });
};

let last: Promise<void> = Promise.resolve();

/** One write after the other: each holds the whole project. */
const write = async (force = false): Promise<void> => {
  const before = last;
  const next = (async () => {
    await before;
    await writeNow(force);
  })();
  last = next.catch(() => {
    useLinkedFile.setState({ problem: "missing" });
  });
  useLinkedFile.setState({ pending: true });
  await last;
  if (timer === null) {
    useLinkedFile.setState({ pending: false });
  }
};

let timer: ReturnType<typeof setTimeout> | null = null;

const flush = (): void => {
  if (timer === null) {
    return;
  }
  clearTimeout(timer);
  timer = null;
  void write();
};

const schedule = (): void => {
  const { file, problem } = useLinkedFile.getState();
  if (!file || problem !== null) {
    // A file that waits for the user is renewed once they have answered.
    return;
  }
  if (timer !== null) {
    clearTimeout(timer);
  }
  timer = setTimeout(flush, SETTLE_MS);
  useLinkedFile.setState({ pending: true });
};

const load = async (projectId: string | null): Promise<void> => {
  if (timer !== null) {
    clearTimeout(timer);
    timer = null;
  }
  useLinkedFile.setState(UNLINKED);
  const files = adapter();
  if (!(files && projectId)) {
    return;
  }
  const file = await files.get(projectId);
  if (!file || openProjectId() !== projectId) {
    return;
  }
  useLinkedFile.setState({
    file,
    problem: file.writable ? null : "not-allowed",
  });
  // What the last visit stored after its last write (the tab was closed
  // first) is caught up on now.
  const status = await readBackupStatus();
  if (status && status.changes > 0) {
    schedule();
  }
};

const onHide = (): void => {
  if (document.visibilityState === "hidden") {
    flush();
  }
};

/**
 * Renews the file after every stored change, and at once when the tab is
 * hidden. Returns what stops it again.
 */
export const watchLinkedFile = (): (() => void) => {
  const stop = useApp.subscribe((state, previous) => {
    const projectId = state.project?.ref.id ?? null;
    if (projectId !== (previous.project?.ref.id ?? null)) {
      void load(projectId);
      return;
    }
    // Stored rows change with a stored write only, never with a draft.
    if (projectId && state.rows !== previous.rows) {
      schedule();
    }
  });
  document.addEventListener("visibilitychange", onHide);
  void load(openProjectId());
  return () => {
    stop();
    document.removeEventListener("visibilitychange", onHide);
  };
};

/**
 * Asks where the project file should be. The answer is the file's name,
 * `null` when the user cancels; `linkChosenFile` then ties it to the open
 * project. Two steps, so that a new project is created only once its place
 * is known.
 */
export const chooseProjectFile = async (
  project: string
): Promise<string | null> =>
  (await adapter()?.choose(exportFileName(project, "tilia"))) ?? null;

/** Ties the file chosen last to the open project and writes it. */
export const linkChosenFile = async (): Promise<void> => {
  const projectId = openProjectId();
  const file = projectId ? await adapter()?.link(projectId) : null;
  if (!file) {
    return;
  }
  useLinkedFile.setState({ file, problem: null });
  await write();
};

/** Chooses a file for the open project and writes it. False when cancelled. */
export const linkProjectFile = async (): Promise<boolean> => {
  const state = useApp.getState();
  if (
    !state.project ||
    (await chooseProjectFile(projectName(state))) === null
  ) {
    return false;
  }
  await linkChosenFile();
  return true;
};

/** Asks the user to allow writing again, then renews the file. */
export const allowLinkedFile = async (): Promise<void> => {
  const projectId = openProjectId();
  if (projectId && (await adapter()?.allow(projectId))) {
    await write();
  }
};

/** Replaces a file that was changed outside with what the app holds. */
export const overwriteLinkedFile = async (): Promise<void> => {
  await write(true);
};
