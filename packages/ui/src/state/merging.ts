import { pairPersons } from "@urahn/core";
import type {
  IncomingTree,
  MergeOptions,
  PersonPair,
  PickedFile,
  TreeSnapshot,
} from "@urahn/core";
import { create } from "zustand";

import { openFileChoice } from "../shell/file-choice-dialog";
import {
  importFile,
  mayLeaveProject,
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
  /** The file as a GEDCOM file or GEDZIP (`readToMerge`). */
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

/**
 * A tree is open that this family file can be merged into; a `.urahn`
 * file is merged as the GEDZIP its tree makes.
 */
const mergeOffered = (): boolean =>
  previewFeatureOn("zusammenfuehren") &&
  (useApp.getState().stored?.persons.size ?? 0) > 0;

/** Reads a file for the page and goes there. */
const beginMerge = async (file: PickedFile): Promise<void> => {
  const { family, incoming } = await readToMerge(file);
  useMerging.setState({
    merging: { apart: new Set(), citeFile: true, file: family, incoming },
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

/** The persons of the file the user said are no one here, by row id. */
const apartIds = (
  incoming: TreeSnapshot,
  apart: ReadonlySet<string>
): Set<string> =>
  new Set(
    [...incoming.persons.values()].flatMap((person) =>
      person.gedcomXref && apart.has(person.gedcomXref) ? [person.id] : []
    )
  );

/**
 * The pairs as the user left them: a person set apart is paired with no
 * one, and nobody is found through them (`pairPersons`).
 */
export const pairsLeft = (
  here: TreeSnapshot,
  incoming: TreeSnapshot,
  apart: ReadonlySet<string>
): PersonPair[] => pairPersons(here, incoming, apartIds(incoming, apart));

/** Merges the file of the page into the tree, as one step. */
export const finishMerge = async (
  fileSource: MergeOptions["fileSource"]
): Promise<void> => {
  const { merging } = useMerging.getState();
  if (!merging) {
    return;
  }
  await mergeFile(merging.file, (here, incoming) => ({
    fileSource: merging.citeFile ? fileSource : null,
    pairs: pairsLeft(here, incoming.snapshot, merging.apart),
  }));
  endMerge();
};

/**
 * Opens a family file: as a project of its own, or, while a tree is open,
 * merged into it if the user says so. False when nothing happened.
 */
export const openFile = async (file: PickedFile): Promise<boolean> => {
  if (!mergeOffered()) {
    return await importFile(file);
  }
  const returnValue = await openFileChoice(file.name);
  if (returnValue === "merge") {
    // An edit page open with changes is asked about first, as on import.
    if (!(await mayLeaveProject())) {
      return false;
    }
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
