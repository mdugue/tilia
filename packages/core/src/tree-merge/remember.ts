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
 * Keeping stands in a project (D-108). The stands are read from the
 * database, not from a snapshot, which may be older than the last one
 * written; and they are written without a step in the change history, so
 * a file written or read in leaves nothing to undo or save.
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

const keep = async (store: TreeStore, base: MergeBase): Promise<void> => {
  const kept = await storedBases(store);
  await store.write(
    (tx) => {
      tx.setMeta(MERGE_BASES_META_KEY, withBase(kept, base));
    },
    { log: false, reindex: false, step: false }
  );
};

/**
 * A stand for a file written in full from `snapshot`, kept in the project:
 * the file names it in its header.
 */
export const standForExport = async (
  store: TreeStore,
  snapshot: TreeSnapshot,
  at: number
): Promise<FileStand> => {
  const { base, stand } = newStand(snapshot, at, await storedBases(store));
  await keep(store, base);
  return stand;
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
    const records = fingerprintsOf(await store.snapshot());
    await keep(store, { at, records, stand: stand.stand });
  }
};
