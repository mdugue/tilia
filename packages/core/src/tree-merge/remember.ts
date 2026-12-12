import type { TreeSnapshot } from "../snapshot/types";
import type { TreeStore } from "../store/store";
import {
  MERGE_BASES_META_KEY,
  fingerprintsOf,
  newStand,
  parseBases,
  withBase,
} from "./base";
import type { FileStand, MergeBase } from "./base";

/*
 * Keeping stands in a project (D-115). The stands are read from the
 * database only where they are used: a snapshot does not carry them
 * (snapshot/build.ts). They are written without a step in the change
 * history, so a file written or read in leaves nothing to undo or save.
 */

/** The stands the project keeps, as stored now. */
export const storedBases = async (store: TreeStore): Promise<MergeBase[]> => {
  const { rows } = await store.adapter.query({
    params: [MERGE_BASES_META_KEY],
    sql: "SELECT value FROM tree_meta WHERE key = ?",
  });
  const [row] = rows;
  return parseBases(row ? String(row[0]) : undefined);
};

/**
 * A stand for a file written in full: the file names it in its header, and
 * the project keeps it with `keepStand` once the file is saved.
 */
export const exportStand = async (store: TreeStore): Promise<FileStand> =>
  newStand(await storedBases(store));

/**
 * Keeps a stand in the project: the fingerprints of the records of
 * `snapshot`, the tree the file was written from or read into.
 */
export const keepStand = async (
  store: TreeStore,
  stand: FileStand,
  snapshot: TreeSnapshot,
  at: number
): Promise<void> => {
  const kept = await storedBases(store);
  const base: MergeBase = {
    at,
    records: fingerprintsOf(snapshot),
    stand: stand.stand,
  };
  await store.write(
    (tx) => {
      tx.setMeta(MERGE_BASES_META_KEY, withBase(kept, base));
    },
    { log: false, reindex: false, step: false }
  );
};

/**
 * A project read in from a file Urahn wrote in full shares that stand: it
 * keeps the fingerprints of its records as they came.
 */
export const rememberStand = async (
  store: TreeStore,
  stand: FileStand | null,
  at: number
): Promise<void> => {
  if (stand) {
    await keepStand(store, stand, await store.snapshot(), at);
  }
};
