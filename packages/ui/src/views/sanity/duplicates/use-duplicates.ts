import { findDuplicates } from "@urahn/core";
import type { Duplicates, TreeSnapshot } from "@urahn/core";
import { useEffect, useState } from "react";

const NOTHING: Duplicates = { finds: [], inside: [] };

/**
 * Places, sources, archives and citations entered twice, looked for after
 * the current frame like the checks (`useSanityIssues`).
 */
export const useDuplicates = (
  snapshot: TreeSnapshot
): { duplicates: Duplicates; pending: boolean } => {
  const [search, setSearch] = useState<{
    snapshot: TreeSnapshot;
    duplicates: Duplicates;
  } | null>(null);
  useEffect(() => {
    const handle = setTimeout(() => {
      setSearch({ duplicates: findDuplicates(snapshot), snapshot });
    }, 0);
    return () => {
      clearTimeout(handle);
    };
  }, [snapshot]);
  return {
    duplicates: search?.duplicates ?? NOTHING,
    pending: search?.snapshot !== snapshot,
  };
};
