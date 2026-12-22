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
  MergePlan,
  PersonPair,
  PickedFile,
  TreeSnapshot,
} from "@urahn/core";
import { create } from "zustand";

import {
  mayLeaveProject,
  mergeFile,
  pickImportFile,
  readToMerge,
  storedMergeBases,
  undoMerge,
  useApp,
} from "./app";
import type { MergedFile } from "./app";
import { currentRoute, navigate } from "./router";

/*
 * "Importieren …": a family file is merged into the open tree (D-106,
 * D-140). The page `#/merge` shows first what the file brings; nothing is
 * stored before the page says so. Once it is stored, the page shows what
 * came of it, until another file is imported or the tree is left.
 */

/**
 * What the user said about the file. A person of the file goes by their
 * record id there (`INDI` xref), since the file is read again on saving,
 * with rows of new ids.
 */
export interface MergeAnswers {
  /** Persons of the file who are no one here. */
  apart: ReadonlySet<string>;
  /** Persons of the file, and who they are here. */
  same: ReadonlyMap<string, string>;
  /** New persons of the file who are not taken. */
  leave: ReadonlySet<string>;
  /** Values of the file that come before the one here (`leadKey`). */
  lead: ReadonlySet<string>;
  /**
   * Persons here, by id, that stay as they are although the base says the
   * file changed or deleted them (D-115).
   */
  keep: ReadonlySet<string>;
}

/** A file read for the page, and what the user has said about it. */
export interface Merging {
  /** The file as a GEDCOM file or GEDZIP (`readToMerge`). */
  file: PickedFile;
  incoming: IncomingTree;
  answers: MergeAnswers;
  /** Whether a source for the file cites what it adds. */
  citeFile: boolean;
  /** The stands the project keeps, read when the file was (D-115). */
  bases: readonly MergeBase[];
}

/** Two persons here who may be one: a question left open on importing. */
export interface OpenPair {
  newId: string;
  hereId: string;
}

/** What an import left behind, for the page that says so. */
export interface Imported {
  fileName: string;
  projectId: string;
  /** New persons, and persons here who got something, by id. */
  newIds: string[];
  changedIds: string[];
  removed: number;
  open: OpenPair[];
  /** A row the import added: gone once it is taken back. */
  witness: string | null;
  depth: MergedFile["depth"];
}

export const useMerging = create<{
  merging: Merging | null;
  imported: Imported | null;
}>(() => ({ imported: null, merging: null }));

export const NO_ANSWERS: MergeAnswers = {
  apart: new Set(),
  keep: new Set(),
  lead: new Set(),
  leave: new Set(),
  same: new Map(),
};

/**
 * Reads a file for the page and goes there. An edit page open with changes
 * is asked about first. False when the user stays with it.
 */
export const beginMerge = async (file: PickedFile): Promise<boolean> => {
  if (!(await mayLeaveProject())) {
    return false;
  }
  const [{ family, incoming }, bases] = await Promise.all([
    readToMerge(file),
    storedMergeBases(),
  ]);
  useMerging.setState({
    imported: null,
    merging: {
      answers: NO_ANSWERS,
      bases,
      citeFile: true,
      file: family,
      incoming,
    },
  });
  navigate({ view: "merge" });
  return true;
};

/** Lets the user choose a file and shows what it brings; false when not. */
export const pickAndImport = async (): Promise<boolean> => {
  const [file] = await pickImportFile();
  return file ? await beginMerge(file) : false;
};

export const endMerge = (): void => {
  useMerging.setState({ merging: null });
};

// A page left another way than by Cancel lets the file read for it go. What
// an import left behind stays, so the way back to it is there.
globalThis.addEventListener?.("hashchange", () => {
  if (currentRoute().view !== "merge") {
    endMerge();
  }
});

const answer = (change: (answers: MergeAnswers) => Partial<MergeAnswers>) => {
  const { merging } = useMerging.getState();
  if (merging) {
    useMerging.setState({
      merging: {
        ...merging,
        answers: { ...merging.answers, ...change(merging.answers) },
      },
    });
  }
};

const withValues = (
  set: ReadonlySet<string>,
  values: readonly string[],
  on: boolean
): Set<string> => {
  const next = new Set(set);
  for (const value of values) {
    if (on) {
      next.add(value);
    } else {
      next.delete(value);
    }
  }
  return next;
};

/** Says who persons of the file are here: each is asked about once. */
export const setSame = (
  pairs: readonly (readonly [string, string])[]
): void => {
  answer(({ apart, same }) => {
    const next = new Map(same);
    for (const [xref, hereId] of pairs) {
      // A person here is one person of the file, the one named last.
      for (const [other, taken] of next) {
        if (taken === hereId) {
          next.delete(other);
        }
      }
      next.set(xref, hereId);
    }
    return {
      apart: withValues(
        apart,
        pairs.map(([xref]) => xref),
        false
      ),
      same: next,
    };
  });
};

/** Says that a person of the file is no one here, or takes that back. */
export const setApart = (xref: string, isApart: boolean): void => {
  answer(({ apart, same }) => {
    const next = new Map(same);
    next.delete(xref);
    return { apart: withValues(apart, [xref], isApart), same: next };
  });
};

/** Takes an answer back: the person is as the file was read again. */
export const forgetAnswer = (xref: string): void => {
  setApart(xref, false);
};

/** Leaves new persons of the file out, or takes them after all. */
export const setLeft = (xrefs: readonly string[], left: boolean): void => {
  answer(({ leave }) => ({ leave: withValues(leave, xrefs, left) }));
};

/** Puts the file's version of a value first, or the one here. */
export const setLead = (key: string, fileFirst: boolean): void => {
  answer(({ lead }) => ({ lead: withValues(lead, [key], fileFirst) }));
};

/** Keeps a person here as they are, or takes the file's change after all. */
export const setKeep = (personId: string, keep: boolean): void => {
  answer((answers) => ({ keep: withValues(answers.keep, [personId], keep) }));
};

export const setCiteFile = (citeFile: boolean): void => {
  const { merging } = useMerging.getState();
  if (merging) {
    useMerging.setState({ merging: { ...merging, citeFile } });
  }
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

/** Who the persons of the file are here, in the row ids of its reading. */
export interface Pairing {
  pairs: readonly PersonPair[];
  /**
   * The persons of the file who are no one here: the ones the user said so
   * of, and the ones deleted here that the file left as they were (D-115).
   */
  apart: ReadonlySet<string>;
}

/** The pairs as the user left them (`pairPersons`). */
export const pairingFor = (
  here: TreeSnapshot,
  incoming: IncomingTree,
  answers: Pick<MergeAnswers, "apart" | "same">,
  comparison: BaseComparison | null
): Pairing => {
  const apart = new Set<string>();
  const same = new Map<string, string>();
  for (const person of incoming.snapshot.persons.values()) {
    const { gedcomXref: xref, id } = person;
    if (
      (xref && answers.apart.has(xref)) ||
      comparison?.stayDeleted.has(recordKey("person", person))
    ) {
      apart.add(id);
    }
    const hereId = xref ? answers.same.get(xref) : undefined;
    if (hereId) {
      same.set(id, hereId);
    }
  }
  return {
    apart,
    pairs: pairPersons(here, incoming.snapshot, { apart, same }),
  };
};

/** What the plan is made with: the pairs and the other answers. */
export const mergeOptionsFor = (
  incoming: IncomingTree,
  { answers, citeFile }: Pick<Merging, "answers" | "citeFile">,
  pairs: readonly PersonPair[],
  comparison: BaseComparison | null,
  fileSource: MergeOptions["fileSource"]
): MergeOptions => {
  const { keep, lead } = answers;
  const leave = new Set(
    [...incoming.snapshot.persons.values()].flatMap(({ gedcomXref, id }) =>
      gedcomXref && answers.leave.has(gedcomXref) ? [id] : []
    )
  );
  return {
    base: comparison,
    fileSource: citeFile ? fileSource : null,
    keep,
    lead,
    leave,
    pairs,
  };
};

/** A row that is there as long as the import is. */
const witnessOf = ({ fileSourceId, rows }: MergePlan): string | null =>
  fileSourceId ??
  rows.persons.at(0)?.id ??
  rows.events.at(0)?.id ??
  rows.names.at(0)?.id ??
  null;

/** What the page knew of the file as it was taken. */
interface TakenFile {
  fileSource: MergeOptions["fileSource"];
  changedIds: string[];
  /** Questions left open: the person of the file, and who they may be. */
  open: readonly { xref: string; hereId: string }[];
}

/** Merges the file of the page into the tree; the page then says so. */
export const finishMerge = async ({
  fileSource,
  changedIds,
  open,
}: TakenFile): Promise<void> => {
  const { merging } = useMerging.getState();
  const projectId = useApp.getState().project?.ref.id;
  if (!(merging && projectId)) {
    return;
  }
  const { answers, bases, file } = merging;
  const merged = await mergeFile(file, (here, incoming) => {
    const comparison = sharedBase(here, incoming, bases)?.comparison ?? null;
    const { pairs } = pairingFor(here, incoming, answers, comparison);
    return mergeOptionsFor(incoming, merging, pairs, comparison, fileSource);
  });
  if (!merged) {
    return;
  }
  const { depth, plan } = merged;
  const newByXref = new Map(
    plan.rows.persons.map((person) => [person.gedcomXref, person.id])
  );
  useMerging.setState({
    imported: {
      changedIds,
      depth,
      fileName: file.name,
      newIds: plan.rows.persons.map((person) => person.id),
      open: open.flatMap(({ hereId, xref }) => {
        const newId = newByXref.get(xref);
        return newId ? [{ hereId, newId }] : [];
      }),
      projectId,
      removed: plan.removals.persons.length,
      witness: witnessOf(plan),
    },
    merging: null,
  });
};

/** Takes the import back; false when the tree was changed since. */
export const undoImport = async (): Promise<boolean> => {
  const { imported } = useMerging.getState();
  if (!(imported && (await undoMerge(imported)))) {
    return false;
  }
  useMerging.setState({ imported: null });
  return true;
};

/** A question is settled after the import: merged, or two persons. */
export const settleOpen = (newId: string): void => {
  const { imported } = useMerging.getState();
  if (imported) {
    useMerging.setState({
      imported: {
        ...imported,
        open: imported.open.filter((pair) => pair.newId !== newId),
      },
    });
  }
};

/** Whether what an import left behind is still in the open tree. */
export const importStands = (
  imported: Imported,
  projectId: string | undefined,
  stored: TreeSnapshot
): boolean => {
  const { witness } = imported;
  return (
    imported.projectId === projectId &&
    (witness === null ||
      [stored.sources, stored.persons, stored.events, stored.names].some(
        (rows) => rows.has(witness)
      ))
  );
};
