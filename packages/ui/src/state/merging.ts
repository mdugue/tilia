import { createDialogController } from "@ui-sdk/react/dialog";
import { pairPersons } from "@urahn/core";
import type {
  IncomingTree,
  MergeOptions,
  PersonPair,
  PickedFile,
  TreeSnapshot,
} from "@urahn/core";
import { create } from "zustand";

import {
  importFile,
  isArchiveFile,
  mergeFile,
  pickImportFile,
  readToMerge,
  useApp,
} from "./app";
import { previewFeatureOn } from "./preview-features";
import { currentRoute, navigate } from "./router";

/*
 * Merging a family file into the open tree (D-106): a file that is opened
 * while a tree is open asks whether it becomes a project of its own or is
 * merged into this one. Merging shows the page `#/merge` first, where the
 * pairs the file was read into can be undone; nothing is stored before the
 * page says so.
 */

/** A file read for the page, and what the user has said about it. */
export interface Merging {
  file: PickedFile;
  incoming: IncomingTree;
  /**
   * Persons of the file that are someone else than the person they were
   * paired with, by their record id in the file (`INDI` xref): the file is
   * read again on saving, with rows of new ids.
   */
  apart: ReadonlySet<string>;
  /** Whether a source for the file cites what it adds. */
  citeFile: boolean;
}

export const useMerging = create<{ merging: Merging | null }>(() => ({
  merging: null,
}));

/** How a file that comes while a tree is open is opened. */
type FileChoice = "merge" | "project";

export const fileChoice = createDialogController<
  { name: string },
  FileChoice
>();

/** A tree is open that this family file can be merged into. */
const mergeOffered = (file: PickedFile): boolean =>
  previewFeatureOn("zusammenfuehren") &&
  (useApp.getState().stored?.persons.size ?? 0) > 0 &&
  !isArchiveFile(file);

/** Reads a file for the page and goes there. */
const beginMerge = async (file: PickedFile): Promise<void> => {
  const incoming = await readToMerge(file);
  useMerging.setState({
    merging: { apart: new Set(), citeFile: true, file, incoming },
  });
  navigate({ view: "merge" });
};

export const endMerge = (): void => {
  useMerging.setState({ merging: null });
};

// A page left another way than by Cancel lets the file read for it go.
globalThis.addEventListener?.("hashchange", () => {
  if (currentRoute().view !== "merge") {
    endMerge();
  }
});

/** Says that a person of the file is someone else, or the same after all. */
export const setApart = (xref: string, apart: boolean): void => {
  const { merging } = useMerging.getState();
  if (!merging) {
    return;
  }
  const next = new Set(merging.apart);
  if (apart) {
    next.add(xref);
  } else {
    next.delete(xref);
  }
  useMerging.setState({ merging: { ...merging, apart: next } });
};

export const setCiteFile = (citeFile: boolean): void => {
  const { merging } = useMerging.getState();
  if (merging) {
    useMerging.setState({ merging: { ...merging, citeFile } });
  }
};

/** Whether the user said that this pair is two persons. */
export const isApart = (
  pair: PersonPair,
  incoming: TreeSnapshot,
  apart: ReadonlySet<string>
): boolean => {
  const xref = incoming.persons.get(pair.incomingId)?.gedcomXref;
  return Boolean(xref && apart.has(xref));
};

/** What the merge is handed: the pairs as the user left them, the source. */
export const mergeOptions = (
  proposed: readonly PersonPair[],
  incoming: TreeSnapshot,
  merging: Pick<Merging, "apart" | "citeFile">,
  fileSource: MergeOptions["fileSource"]
): MergeOptions => ({
  fileSource: merging.citeFile ? fileSource : null,
  pairs: proposed.filter((pair) => !isApart(pair, incoming, merging.apart)),
});

/** Merges the file of the page into the tree, as one step. */
export const finishMerge = async (
  fileSource: MergeOptions["fileSource"]
): Promise<void> => {
  const { merging } = useMerging.getState();
  if (!merging) {
    return;
  }
  await mergeFile(merging.file, (here, incoming) =>
    mergeOptions(
      pairPersons(here, incoming.snapshot),
      incoming.snapshot,
      merging,
      fileSource
    )
  );
  endMerge();
};

/**
 * Opens a family file: as a project of its own, or, while a tree is open,
 * merged into it if the user says so. False when nothing happened.
 */
export const openFile = async (file: PickedFile): Promise<boolean> => {
  if (!mergeOffered(file)) {
    return await importFile(file);
  }
  const { returnValue } = await fileChoice.open({
    payload: { name: file.name },
  });
  if (returnValue === "merge") {
    await beginMerge(file);
    return true;
  }
  return returnValue === "project" ? await importFile(file) : false;
};

/** Opens a file that was dropped on the app. */
export const openDropped = async (file: File): Promise<boolean> =>
  await openFile({
    bytes: new Uint8Array(await file.arrayBuffer()),
    name: file.name,
  });

/** Lets the user choose a file and opens it. False when cancelled. */
export const pickAndOpen = async (): Promise<boolean> => {
  const [file] = await pickImportFile();
  return file ? await openFile(file) : false;
};
