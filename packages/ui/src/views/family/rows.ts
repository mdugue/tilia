import type { TreeSnapshot } from "@urahn/core";

import { buildPersonRows } from "../persons/rows";
import type { PersonRow } from "../persons/rows";
import { yearsOf } from "./years";
import type { Years } from "./years";

/*
 * What the lenses know of every person, worked out once per state of the
 * tree: changing from one lens to the next builds nothing anew.
 */

const rows = new WeakMap<
  TreeSnapshot,
  { rows: PersonRow[]; unnamed: string }
>();

export const personRowsOf = (
  snapshot: TreeSnapshot,
  unnamed: string
): PersonRow[] => {
  const known = rows.get(snapshot);
  if (known?.unnamed === unnamed) {
    return known.rows;
  }
  const built = buildPersonRows(snapshot, unnamed);
  rows.set(snapshot, { rows: built, unnamed });
  return built;
};

const years = new WeakMap<TreeSnapshot, Map<string, Years>>();

/** The years of everyone who has any; who has none is not in it. */
export const allYearsOf = (
  snapshot: TreeSnapshot
): ReadonlyMap<string, Years> => {
  const known = years.get(snapshot);
  if (known) {
    return known;
  }
  const built = new Map<string, Years>();
  for (const id of snapshot.persons.keys()) {
    const own = yearsOf(snapshot, id);
    if (own) {
      built.set(id, own);
    }
  }
  years.set(snapshot, built);
  return built;
};
