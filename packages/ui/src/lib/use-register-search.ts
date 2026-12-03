import type { TreeSnapshot } from "@urahn/core";
import { useMemo } from "react";

import { searchEntries } from "./search";
import type { SearchEntry, SearchResult } from "./search";

/**
 * The full-text search of a register. The index holds a search key of every
 * note and transcription, so it is built once a search starts, not with the
 * rows. `build` must be the same function between renders.
 */
export const useRegisterSearch = (
  snapshot: TreeSnapshot,
  query: string,
  build: (snapshot: TreeSnapshot) => SearchEntry[]
): SearchResult | null => {
  const searching = query.trim() !== "";
  const index = useMemo(
    () => (searching ? build(snapshot) : null),
    [snapshot, searching, build]
  );
  return useMemo(
    () => (index ? searchEntries(index, query) : null),
    [index, query]
  );
};
