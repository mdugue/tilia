import {
  baseFor,
  compareWithBase,
  fileStandOf,
  pairPersons,
  recordKey,
} from "@urahn/core";
import type {
  BaseComparison,
  IncomingTree,
  MergeBase,
  MergeOptions,
  PersonPair,
  PickedFile,
  TreeSnapshot,
} from "@urahn/core";
import { create } from "zustand";

import { mergeFile, readToMerge, storedMergeBases, useApp } from "./app";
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
  /**
   * Persons here, by id, that stay as they are although the base says the
   * file changed or deleted them (D-115).
   */
  keep: ReadonlySet<string>;
  /** The stands the project keeps, read when the file was (D-115). */
  bases: readonly MergeBase[];
}

export const useMerging = create<{ merging: Merging | null }>(() => ({
  merging: null,
}));

/**
 * A tree is open that this family file can be merged into; a `.urahn`
 * file is merged as the GEDZIP its tree makes.
 */
export const mergeOffered = (): boolean =>
  previewFeatureOn("zusammenfuehren") &&
  (useApp.getState().stored?.persons.size ?? 0) > 0;

/** Reads a file for the page and goes there. */
export const beginMerge = async (file: PickedFile): Promise<void> => {
  const [{ family, incoming }, bases] = await Promise.all([
    readToMerge(file),
    storedMergeBases(),
  ]);
  useMerging.setState({
    merging: {
      apart: new Set(),
      bases,
      citeFile: true,
      file: family,
      incoming,
      keep: new Set(),
    },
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

/** Adds a value to one of the sets of the page, or takes it out. */
const toggle = (field: "apart" | "keep", value: string, on: boolean): void => {
  const { merging } = useMerging.getState();
  if (!merging) {
    return;
  }
  const next = new Set(merging[field]);
  if (on) {
    next.add(value);
  } else {
    next.delete(value);
  }
  useMerging.setState({ merging: { ...merging, [field]: next } });
};

/** Says that a person of the file is someone else, or the same after all. */
export const setApart = (xref: string, apart: boolean): void => {
  toggle("apart", xref, apart);
};

/** Keeps a person here as they are, or takes the file's change after all. */
export const setKeep = (personId: string, keep: boolean): void => {
  toggle("keep", personId, keep);
};

/** The base the file and the tree share, and what it says (D-115). */
export interface SharedBase {
  base: MergeBase;
  comparison: BaseComparison;
}

export const sharedBase = (
  here: TreeSnapshot,
  incoming: IncomingTree,
  bases: readonly MergeBase[]
): SharedBase | null => {
  const base = baseFor(bases, fileStandOf(incoming.reading.header));
  return base
    ? { base, comparison: compareWithBase(here, incoming.snapshot, base) }
    : null;
};

export const setCiteFile = (citeFile: boolean): void => {
  const { merging } = useMerging.getState();
  if (merging) {
    useMerging.setState({ merging: { ...merging, citeFile } });
  }
};

/**
 * The persons of the file that are no one here, by row id: the ones the
 * user set apart, and the ones deleted here that the file left as they
 * were (D-115).
 */
const apartIds = (
  incoming: TreeSnapshot,
  apart: ReadonlySet<string>,
  comparison: BaseComparison | null
): Set<string> =>
  new Set(
    [...incoming.persons.values()].flatMap((person) =>
      (person.gedcomXref && apart.has(person.gedcomXref)) ||
      comparison?.stayDeleted.has(recordKey("person", person))
        ? [person.id]
        : []
    )
  );

/**
 * The pairs as the user left them: a person set apart is paired with no
 * one, and nobody is found through them (`pairPersons`).
 */
export const pairsLeft = (
  here: TreeSnapshot,
  incoming: TreeSnapshot,
  apart: ReadonlySet<string>,
  comparison: BaseComparison | null
): PersonPair[] =>
  pairPersons(here, incoming, apartIds(incoming, apart, comparison));

/** Merges the file of the page into the tree, as one step. */
export const finishMerge = async (
  fileSource: MergeOptions["fileSource"]
): Promise<void> => {
  const { merging } = useMerging.getState();
  if (!merging) {
    return;
  }
  await mergeFile(merging.file, (here, incoming) => {
    const comparison =
      sharedBase(here, incoming, merging.bases)?.comparison ?? null;
    return {
      base: comparison,
      fileSource: merging.citeFile ? fileSource : null,
      keep: merging.keep,
      pairs: pairsLeft(here, incoming.snapshot, merging.apart, comparison),
    };
  });
  endMerge();
};
