import type { TreeSnapshot } from "@urahn/core";

import { useSnapshot, useStoredSnapshot } from "../../state/app";
import { buildPersonRows } from "../persons/rows";
import type { PersonRow } from "../persons/rows";
import { useTreeEditing } from "../tree/root";
import { livedIn, yearsOf } from "./years";
import type { Years } from "./years";

/*
 * What the lenses know of every person, worked out once per state of the
 * tree: changing from one lens to the next builds nothing anew.
 */

/**
 * The tree the search, the filter and the years go by. While it is edited
 * they are out of sight: every step of the draft would build them anew.
 */
export const useFamilySnapshot = (): TreeSnapshot => {
  const shown = useSnapshot();
  const stored = useStoredSnapshot();
  return useTreeEditing() ? stored : shown;
};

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

/** Those of them who lived in a year; everybody without one. */
export const livingIn = (
  snapshot: TreeSnapshot,
  persons: readonly PersonRow[],
  year: number | null
): readonly PersonRow[] => {
  if (year === null) {
    return persons;
  }
  const lived = allYearsOf(snapshot);
  return persons.filter(({ id }) => livedIn(lived.get(id), year));
};

/** Somebody of whom the years are known. */
export interface Life {
  personId: string;
  years: Years;
}
