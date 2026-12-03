import type { TreeSnapshot } from "@urahn/core";
import { useMemo } from "react";

import { searchEntries } from "./search";
import type { SearchEntry, SearchResult } from "./search";

type Build = (snapshot: TreeSnapshot) => SearchEntry[];

/**
 * The index of a register holds a search key of every note and
 * transcription, so it is built for the first search of a snapshot and
 * kept as long as the snapshot is: a search that is cleared and typed
 * again, or a register that is left and come back to, builds nothing anew.
 */
const indexes = new WeakMap<TreeSnapshot, Map<Build, SearchEntry[]>>();

const indexOf = (snapshot: TreeSnapshot, build: Build): SearchEntry[] => {
  const built = indexes.get(snapshot) ?? new Map<Build, SearchEntry[]>();
  indexes.set(snapshot, built);
  const index = built.get(build) ?? build(snapshot);
  built.set(build, index);
  return index;
};

/**
 * The full-text search of a register: `null` when nothing is searched.
 * `build` is the register's `build…SearchIndex`, the same function between
 * renders.
 */
export const useRegisterSearch = (
  snapshot: TreeSnapshot,
  query: string,
  build: Build
): SearchResult | null =>
  useMemo(
    () =>
      query.trim() === ""
        ? null
        : searchEntries(indexOf(snapshot, build), query),
    [snapshot, query, build]
  );
