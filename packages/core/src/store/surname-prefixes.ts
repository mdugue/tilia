import { inArray } from "drizzle-orm";

import { splitSurnamePrefix } from "../gedcom/shared/names.ts";
import { personNames } from "../schema";
import { phoneticColumns } from "./commands";
import type { TreeStore } from "./store";

const QUERY_CHUNK = 500;

type NameRow = typeof personNames.$inferSelect;

const loadNames = async (
  store: TreeStore,
  nameIds: readonly string[]
): Promise<NameRow[]> => {
  const rows: NameRow[] = [];
  for (let start = 0; start < nameIds.length; start += QUERY_CHUNK) {
    rows.push(
      ...(await store.db
        .select()
        .from(personNames)
        .where(
          inArray(personNames.id, nameIds.slice(start, start + QUERY_CHUNK))
        ))
    );
  }
  return rows;
};

/** The surname as it would stand the other way, or null to leave it. */
const turned = (
  name: NameRow,
  split: boolean
): { surnamePrefix: string | null; surname: string } | null => {
  if (split) {
    return name.surnamePrefix ? null : splitSurnamePrefix(name.surname);
  }
  return name.surnamePrefix && name.surname
    ? {
        surname: `${name.surnamePrefix} ${name.surname}`,
        surnamePrefix: null,
      }
    : null;
};

/**
 * Takes back, or does again, what an import did to these names: with
 * `split`, "von Siemens" is particle and name; without, the particle is
 * part of the surname as the file had it. Part of the import, so it is no
 * step of the change history.
 */
export const setSurnamePrefixSplit = async (
  store: TreeStore,
  nameIds: readonly string[],
  split: boolean
): Promise<void> => {
  const names = await loadNames(store, nameIds);
  await store.write(
    (tx) => {
      for (const name of names) {
        const parts = turned(name, split);
        if (parts) {
          tx.update(personNames, name.id, {
            ...parts,
            ...phoneticColumns({ ...name, ...parts }),
          });
        }
      }
    },
    { log: false, reindex: false }
  );
  await store.rebuildSearchIndex();
};
