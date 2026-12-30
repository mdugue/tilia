import { createLocalStorage } from "@ui-sdk/core";
import { createFlusher, KnownProblemError } from "@urahn/core";
import type {
  LinkedFile,
  LinkedFileAdapter,
  LinkedFileChoice,
  LinkedFileProblem,
  LinkedFileWrite,
} from "@urahn/core";
import { create } from "zustand";

import {
  beforeProjectCloses,
  exportFileName,
  keepProject,
  projectFileBytes,
  projectName,
  useApp,
} from "./app";
import type { AppState } from "./app";
import { noteBackup } from "./backup";
import { storageKindOf } from "./storage";
import { projectKey } from "./storage-keys";

/** What keeps the file on the computer from being renewed. */
export type LinkProblem = LinkedFileProblem;

interface LinkState {
  /** The file the open project is kept in step with, if any. */
  file: { name: string; canRename: boolean } | null;
  problem: LinkProblem | null;
  /** A stored change has not reached the file yet. */
  pending: boolean;
  /** It is not known yet whether the project has a file. */
  loading: boolean;
  /** How often the work was given another file since the app started. */
  moves: number;
}

const UNLINKED = { file: null, pending: false, problem: null } as const;

export const useLinkedFile = create<LinkState>(() => ({
  ...UNLINKED,
  loading: false,
  moves: 0,
}));

/** A stored change waits this long for a next one before the file is renewed. */
const SETTLE_MS = 2000;

/** What is known of a file, as the state holds it. */
const linkOf = ({
  canRename,
  name,
  problem,
}: LinkedFile): Pick<LinkState, "file" | "problem"> => ({
  file: { canRename, name },
  problem,
});

/** The work is in this file from now on. */
const moveTo = (file: LinkedFile): void => {
  useLinkedFile.setState(({ moves }) => ({
    ...linkOf(file),
    moves: moves + 1,
  }));
};

const adapter = (): LinkedFileAdapter | null =>
  useApp.getState().platform?.linkedFiles ?? null;

/**
 * Whether projects can be kept in a file on the computer here: where the
 * platform offers it and the browser keeps what the file is renewed from.
 */
export const canLinkFiles = ({
  platform,
}: Pick<AppState, "platform">): boolean =>
  platform?.linkedFiles !== undefined && storageKindOf(platform) === "browser";

export const useCanLinkFiles = (): boolean => useApp(canLinkFiles);

const openProjectId = (): string | null =>
  useApp.getState().project?.ref.id ?? null;

/**
 * Set while the file is behind what is stored, and kept between visits: a
 * tab closed before the write, or a file that waits for the user, is
 * caught up on when the project is opened again.
 */
const behindMark = (projectId: string) =>
  createLocalStorage(projectKey("fileBehind", projectId));

let marks = 0;

const markBehind = (projectId: string): string => {
  marks += 1;
  const mark = `${Date.now()}-${marks}`;
  behindMark(projectId).set(mark);
  return mark;
};

/** The next write replaces a file that was changed outside. */
let forced = false;
/** A stored change waits for the changes to come to rest. */
let scheduled = false;
/** Writes that were asked for and have not ended yet. */
let waiting = 0;

/** Shows the file as being renewed until `work` and all beside it have ended. */
const whileWriting = async (work: () => Promise<void>): Promise<void> => {
  waiting += 1;
  useLinkedFile.setState({ pending: true });
  try {
    await work();
  } finally {
    waiting -= 1;
    if (waiting === 0 && !scheduled) {
      useLinkedFile.setState({ pending: false });
    }
  }
};

const writeNow = async (): Promise<void> => {
  const force = forced;
  forced = false;
  scheduled = false;
  const files = adapter();
  const projectId = openProjectId();
  const { file } = useLinkedFile.getState();
  if (!(files && projectId && file)) {
    return;
  }
  const startedAt = Date.now();
  const mark = behindMark(projectId).get() ?? markBehind(projectId);
  let outcome: LinkedFileWrite = "failed";
  const bytes = async (): Promise<Uint8Array> => {
    // The file is opened first, and another project may be open by then:
    // its tree must not go into this one's file.
    if (openProjectId() !== projectId) {
      throw new Error("The project of the file is not open any more");
    }
    return await projectFileBytes();
  };
  try {
    outcome = await files.write(projectId, bytes, { force });
  } catch {
    // Shown like a file that could not be written: the next stored change
    // tries again. A project closed meanwhile failed for that reason alone.
  }
  if (outcome === "written") {
    noteBackup(projectId, startedAt);
    // Unless something was stored while the file was written.
    if (behindMark(projectId).get() === mark) {
      behindMark(projectId).remove();
    }
  }
  if (openProjectId() !== projectId) {
    return;
  }
  useLinkedFile.setState({ problem: outcome === "written" ? null : outcome });
};

/**
 * One write after the other, since each holds the whole project, and only
 * once the stored changes have come to rest.
 */
const flusher = createFlusher(
  async () => {
    await whileWriting(writeNow);
  },
  () => {
    // `writeNow` keeps what goes wrong to itself and shows it as a problem.
  },
  { delayMs: SETTLE_MS, restart: true }
);

/** Writes the file now, after a write that still runs. */
const write = async (force = false): Promise<void> => {
  forced ||= force;
  await whileWriting(async () => {
    flusher.schedule();
    await flusher.flush();
  });
};

/**
 * The project whose link is still being read. A change stored meanwhile
 * finds no file to mark as behind, so it is noted here and caught up on
 * once the link is known.
 */
let reading: string | null = null;
let changedWhileReading = false;

const schedule = (): void => {
  const { file, problem } = useLinkedFile.getState();
  const projectId = openProjectId();
  if (file && projectId) {
    markBehind(projectId);
  } else if (projectId && reading === projectId) {
    changedWhileReading = true;
  }
  // A file that waits for the user's answer is renewed once they have
  // given it. One that could not be written is tried again: it may only
  // have been held by another program for a moment.
  if (!file || problem === "changed-outside" || problem === "not-allowed") {
    return;
  }
  scheduled = true;
  flusher.schedule();
  useLinkedFile.setState({ pending: true });
};

const load = async (projectId: string | null): Promise<void> => {
  reading = null;
  changedWhileReading = false;
  const files = adapter();
  const loading = files !== null && projectId !== null;
  useLinkedFile.setState({ ...UNLINKED, loading });
  if (!(files && projectId)) {
    return;
  }
  reading = projectId;
  // Where the link cannot be read (blocked site data), there is none.
  const file = await files.get(projectId).catch(() => null);
  if (reading !== projectId || openProjectId() !== projectId) {
    return;
  }
  reading = null;
  useLinkedFile.setState({ loading: false });
  if (!file) {
    return;
  }
  // A file chosen meanwhile (a new project's) is already being written.
  if (useLinkedFile.getState().file === null) {
    useLinkedFile.setState(linkOf(file));
  }
  // A write that already runs (a file just chosen) carries the mark itself.
  const behind = waiting === 0 && behindMark(projectId).get() !== null;
  if (changedWhileReading || behind) {
    schedule();
  }
};

/** Writes what still waits, and lets a running write end. */
const settle = async (): Promise<void> => {
  await flusher.flush();
};

const onHide = (): void => {
  if (document.visibilityState === "hidden") {
    void flusher.flush();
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
    // Stored rows and kept designs change with a stored write only, never
    // with a draft.
    if (
      projectId &&
      (state.rows !== previous.rows || state.designs !== previous.designs)
    ) {
      schedule();
    }
  });
  const stopSettling = beforeProjectCloses(settle);
  document.addEventListener("visibilitychange", onHide);
  void load(openProjectId());
  return () => {
    stop();
    stopSettling();
    document.removeEventListener("visibilitychange", onHide);
  };
};

/**
 * Asks where a project file should be, first beside the open project's;
 * `null` when the user cancels. The file of a project other than `own` is
 * refused, or its tree would be gone from the computer: the browser has
 * emptied the file by then, so that project writes it again, at once where
 * it is open and else when it is opened next.
 */
const chooseFile = async (project: string, own: string | null) => {
  const near = openProjectId();
  const chosen = await adapter()?.choose(
    exportFileName(project, "urahn"),
    near ?? undefined
  );
  if (!chosen) {
    return null;
  }
  const holder = useApp
    .getState()
    .projects.find(({ id }) => id !== own && chosen.owners.includes(id));
  if (holder) {
    markBehind(holder.id);
    if (holder.id === near) {
      await write();
    }
    throw new KnownProblemError("own-file", {
      params: { project: holder.name },
    });
  }
  return chosen;
};

/**
 * Asks for the file of a project about to be made (a new one, a copy);
 * `null` when the user cancels.
 */
export const chooseNewProjectFile = async (
  name: string
): Promise<LinkedFileChoice | null> => {
  const chosen = await chooseFile(name, null);
  return chosen?.place ?? null;
};

/**
 * Ties a chosen file to a project and writes it: at once where the project
 * is open, else when it is opened next.
 */
export const linkFile = async (
  choice: LinkedFileChoice,
  projectId = openProjectId()
): Promise<void> => {
  if (!projectId) {
    return;
  }
  const file = await choice.linkTo(projectId);
  markBehind(projectId);
  if (openProjectId() !== projectId) {
    return;
  }
  keepProject();
  moveTo(file);
  await write();
};

/** The file a project is kept in step with, if any. */
export const linkedFileOf = async (
  projectId: string
): Promise<{ name: string } | null> =>
  (await adapter()
    ?.get(projectId)
    .catch(() => null)) ?? null;

/**
 * Ties the open project to a file it was opened with or made from, which
 * holds its state already. `behind`: the project went on since, and the
 * file is brought up to it.
 */
export const tieOpenedFile = async (
  place: LinkedFileChoice,
  { behind }: { behind: boolean }
): Promise<void> => {
  const projectId = openProjectId();
  if (!projectId) {
    return;
  }
  const isNew = useLinkedFile.getState().file === null;
  const file = await place.linkTo(projectId);
  keepProject();
  if (isNew) {
    moveTo(file);
  } else {
    useLinkedFile.setState(linkOf(file));
  }
  if (behind) {
    markBehind(projectId);
    await write();
  }
};

/**
 * Chooses a file for the open project and writes it; `null` when cancelled.
 * `leftBehind` is the file it was kept in until then, if that still lies
 * where it was.
 */
export const linkProjectFile = async (): Promise<{
  leftBehind: string | null;
} | null> => {
  const state = useApp.getState();
  const projectId = openProjectId();
  const { file, problem } = useLinkedFile.getState();
  const chosen = projectId
    ? await chooseFile(projectName(state), projectId)
    : null;
  if (!(projectId && chosen)) {
    return null;
  }
  const stays =
    file !== null &&
    problem !== "missing" &&
    !chosen.owners.includes(projectId);
  // Another project may have been opened while the dialog was.
  await linkFile(chosen.place, projectId);
  return { leftBehind: stays ? file.name : null };
};

/** Whether the file can take a new name of its project, as far as is known. */
export const canFollow = ({
  file,
  problem,
}: Pick<LinkState, "file" | "problem">): boolean =>
  file?.canRename === true && (problem === null || problem === "not-allowed");

/**
 * Lets the open project's file follow a new name of the project. Called
 * right from the click, which the browser asks for. False when the file
 * kept its name: the browser cannot rename it, it is out of reach, or the
 * name is taken. After a restart of the browser the file has to be allowed
 * again: asked here.
 */
export const renameLinkedFile = async (project: string): Promise<boolean> => {
  const projectId = openProjectId();
  const { file, problem } = useLinkedFile.getState();
  const name = exportFileName(project, "urahn");
  if (!(projectId && file) || file.name === name) {
    return true;
  }
  if (!canFollow({ file, problem })) {
    return false;
  }
  const waits = problem === "not-allowed";
  if (waits && !(await adapter()?.allow(projectId))) {
    return false;
  }
  // A write that still runs holds the file. One that waits is left waiting:
  // the project's new name is about to be written too.
  const renamed = await flusher.between(
    async () => await adapter()?.rename(projectId, name)
  );
  if (openProjectId() === projectId) {
    if (renamed) {
      useLinkedFile.setState(linkOf(renamed));
    } else if (waits) {
      // Allowed again all the same.
      useLinkedFile.setState({ problem: null });
    }
    if (waits) {
      schedule();
    }
  }
  return Boolean(renamed);
};

/** Asks the user to allow writing again, then renews the file. */
export const allowLinkedFile = async (): Promise<void> => {
  const projectId = openProjectId();
  if (projectId && (await adapter()?.allow(projectId))) {
    await write();
  }
};

/** Tries once more to write a file that could not be written. */
export const retryLinkedFile = async (): Promise<void> => {
  await write();
};

/** Replaces a file that was changed outside with what the app holds. */
export const overwriteLinkedFile = async (): Promise<void> => {
  await write(true);
};
