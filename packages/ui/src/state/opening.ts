import { toast } from "@ui-sdk/react/toast";
import {
  compareWithArchive,
  KnownProblemError,
  readUrahnManifest,
  UnsupportedFileTypeError,
} from "@urahn/core";
import type { LinkedFileChoice, PickedFile, ProjectRef } from "@urahn/core";

import { i18n } from "../i18n";
import { runSave } from "../lib/backup-action";
import { run } from "../lib/run";
import { openFileChoice } from "../shell/file-choice-dialog";
import { askFileState } from "../shell/file-state-dialog";
import {
  deleteProject,
  IMPORT_EXTENSIONS,
  importFile,
  isArchiveFile,
  mayLeaveProject,
  openProject,
  othersOn,
  pickImportFile,
  projectName,
  requirePlatform,
  useApp,
} from "./app";
import { linkedFileOf, tieOpenedFile, useLinkedFile } from "./linked-file";
import { beginMerge } from "./merging";
import { projectStorageOf } from "./storage";
import { projectOfTree } from "./trees";

/*
 * Opening a file (D-119). A project file (`.urahn`) of a tree that is
 * already here opens that project, and its state is compared with the
 * file's; any other file becomes a project of its own. Opening never asks
 * whether a file is meant for the open tree: that is "Importieren …"
 * (`merging.ts`). Only a file dropped on the app can be meant either way
 * (D-140). Where the browser hands out
 * the file's place, a project made from or opened with a project file is
 * kept in step with it from then on (D-62).
 */

/** How long the offer to open an older file's state stays. */
const OFFER_MS = 12_000;

/** A file of another kind, in the words the app has for it. */
const asFamilyFileProblem = (error: unknown): unknown => {
  if (error instanceof UnsupportedFileTypeError) {
    const [name = ""] = error.fileNames;
    return new KnownProblemError("not-family-file", { params: { name } });
  }
  return error;
};

/** Where a picked file lies, and whether it is the project's own file. */
interface Place {
  place: LinkedFileChoice;
  /** The file the project is already kept in step with. */
  own: boolean;
}

/** The project here that holds the tree of a project file, if any. */
const projectOfFile = (file: PickedFile): ProjectRef | null => {
  if (!isArchiveFile(file)) {
    return null;
  }
  let treeId: string | null | undefined = null;
  try {
    ({ treeId } = readUrahnManifest(file.bytes));
  } catch {
    // Not readable: the import says what is wrong with it.
    return null;
  }
  return treeId ? projectOfTree(treeId, useApp.getState().projects) : null;
};

const writtenAt = (file: PickedFile): string | null => {
  try {
    return readUrahnManifest(file.bytes).exportedAt;
  } catch {
    return null;
  }
};

/**
 * Ties the open project to the file it was opened with, unless it is kept
 * in another file already. `behind`: the project went on since, and the
 * file is brought up to its state.
 */
const tieIfFree = async (
  at: Place | null,
  options: { behind: boolean }
): Promise<void> => {
  const projectId = useApp.getState().project?.ref.id;
  if (!(at && projectId)) {
    return;
  }
  if (at.own || (await linkedFileOf(projectId)) === null) {
    await tieOpenedFile(at.place, options);
  }
};

/** How long the note on a file that is not written stays. */
const READ_IN_MS = 12_000;

/**
 * A project file opened without its place (dropped, or in a browser that
 * keeps the place to itself) was read in: what is changed from now on does
 * not reach it. Said at once, with the way to a file that is kept.
 */
const noteReadIn = (file: PickedFile): void => {
  if (
    projectStorageOf(useApp.getState()) !== "browser" ||
    useLinkedFile.getState().file
  ) {
    return;
  }
  toast(i18n.t("transfer:file.readIn", { name: file.name }), {
    action: {
      label: i18n.t("transfer:backup.remindAction"),
      onAction: runSave,
    },
    description: i18n.t("transfer:file.readInHint"),
    duration: READ_IN_MS,
  });
};

/**
 * The project gives way to the file's state: the file becomes a project,
 * kept in step with the file where its place is known, and the old one
 * goes. Asked for only where the file holds the project's state.
 */
const takeFileState = async (
  old: ProjectRef,
  file: PickedFile,
  at: Place | null
): Promise<boolean> => {
  const { project } = useApp.getState();
  // Refused before anything is made: another tab works on the project.
  if (project?.ref.id === old.id && othersOn(project) > 0) {
    throw new KnownProblemError("open-in-tab");
  }
  // A file opened without its place (dropped, double-clicked) leaves the
  // project's own file where it was: the new project is kept in it.
  const kept =
    at ??
    (await requirePlatform()
      .linkedFiles?.read(old.id)
      .catch(() => null));
  if (!(await importFile(file))) {
    return false;
  }
  if (kept) {
    // The project's own file may hold an older state than the one taken.
    await tieOpenedFile(kept.place, { behind: at === null });
  }
  await deleteProject(old);
  return true;
};

/**
 * Opens the project that holds the file's tree and, where the two differ,
 * asks what becomes of the file's state.
 */
const openKnown = async (
  ref: ProjectRef,
  file: PickedFile,
  at: Place | null
): Promise<boolean> => {
  if (
    useApp.getState().project?.ref.id !== ref.id &&
    !(await openProject(ref))
  ) {
    return false;
  }
  const { project } = useApp.getState();
  if (!project) {
    return false;
  }
  const compared = await compareWithArchive(
    requirePlatform(),
    project.db,
    file.bytes
  );
  // A copy to pass on holds neither what was deleted nor the change
  // history: it does not take the project's place, though it is ahead.
  const relation =
    compared === "newer" && readUrahnManifest(file.bytes).forSharing === true
      ? "apart"
      : compared;
  if (relation === "same") {
    await tieIfFree(at, { behind: false });
    return true;
  }
  // A file ahead of the project holds its whole state and more: opening
  // it means its state, as with any document (D-127).
  if (relation === "newer") {
    const taken = await takeFileState(ref, file, at);
    if (taken) {
      toast.success(i18n.t("transfer:fileState.took", { name: file.name }));
    }
    return taken;
  }
  // The project went on from the file: it stays, and the file's state is
  // one click away as a project of its own ("Importieren …" takes in what it
  // holds beyond the project). Only the
  // project's own file catches up with it; any other older file, such as a
  // copy kept on purpose, stays as it is.
  if (relation === "older") {
    if (at?.own) {
      await tieIfFree(at, { behind: true });
    }
    toast(i18n.t("transfer:fileState.older", { name: file.name }), {
      duration: OFFER_MS,
      action: {
        label: i18n.t("transfer:fileState.openOld"),
        onAction: async () => {
          await run(async () => {
            await importFile(file);
          });
        },
      },
    });
    return true;
  }
  // Both went on apart: only here is there something to decide.
  const answer = await askFileState({
    file: file.name,
    project: projectName(useApp.getState()),
    writtenAt: writtenAt(file),
  });
  if (answer === "copy") {
    return await importFile(file);
  }
  if (answer === "merge") {
    // An edit page open with changes is asked about first, as on import.
    if (!(await mayLeaveProject())) {
      return false;
    }
    await beginMerge(file);
  }
  return true;
};

/** Opens a family file as a project of its own; false when it did not. */
const openOther = async (
  file: PickedFile,
  at: Place | null
): Promise<boolean> => {
  const made = await importFile(file);
  if (made && isArchiveFile(file)) {
    await tieIfFree(at, { behind: false });
    noteReadIn(file);
  }
  return made;
};

/**
 * Opens a file: a project file of a tree that is here opens that project,
 * any other becomes a project. `at` is where the file lies,
 * where the platform knows it. False when nothing happened.
 */
export const openFile = async (
  file: PickedFile,
  at: Place | null = null
): Promise<boolean> => {
  const known = projectOfFile(file);
  return known ? await openKnown(known, file, at) : await openOther(file, at);
};

const readDropped = async (file: File): Promise<PickedFile> => ({
  bytes: new Uint8Array(await file.arrayBuffer()),
  name: file.name,
});

/** Opens a file dropped where only opening one makes sense. */
export const openDropped = async (file: File): Promise<boolean> =>
  await openFile(await readDropped(file));

/**
 * A file dropped while a tree is open: it can be meant for that tree or be
 * one of its own, so this is the one place that asks. A project file of a
 * tree that is here opens it, as always. False when nothing happened.
 */
export const openOrImportDropped = async (dropped: File): Promise<boolean> => {
  const file = await readDropped(dropped);
  const state = useApp.getState();
  const isMeantToOpen =
    (state.stored?.persons.size ?? 0) === 0 || projectOfFile(file) !== null;
  if (isMeantToOpen) {
    return await openFile(file);
  }
  const choice = await openFileChoice({
    name: file.name,
    project: projectName(state),
  });
  if (choice === "project") {
    return await openFile(file);
  }
  // An edit page open with changes is asked about first, as on opening.
  if (choice === "merge" && (await mayLeaveProject())) {
    await beginMerge(file);
    return true;
  }
  return false;
};

/**
 * Lets the user choose a file and opens it. Where the browser hands out the
 * file's place, it is asked for with it. False when cancelled.
 */
export const pickAndOpen = async (): Promise<boolean> => {
  const files = requirePlatform().linkedFiles;
  if (files) {
    const picked = await files
      .pick(IMPORT_EXTENSIONS, useApp.getState().project?.ref.id)
      .catch((error: unknown) => {
        throw asFamilyFileProblem(error);
      });
    return picked
      ? await openFile(picked.file, { own: false, place: picked.place })
      : false;
  }
  const [file] = await pickImportFile();
  return file ? await openFile(file) : false;
};

/**
 * Reads the open project's file, changed outside, and asks what becomes of
 * its state, as when it is opened.
 */
export const loadLinkedFile = async (): Promise<void> => {
  const { project } = useApp.getState();
  const read = project
    ? await requirePlatform().linkedFiles?.read(project.ref.id)
    : null;
  if (!project) {
    return;
  }
  if (!read) {
    // Moved or not allowed since: the status offers a new place.
    useLinkedFile.setState({ problem: "missing" });
    return;
  }
  await openKnown(project.ref, read.file, { own: true, place: read.place });
};
