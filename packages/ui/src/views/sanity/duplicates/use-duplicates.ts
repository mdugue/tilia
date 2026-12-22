import { findDuplicates } from "@urahn/core";
import type { Duplicates, TreeSnapshot } from "@urahn/core";
import { useCallback } from "react";

import { useAfterFrame } from "../use-after-frame";

const NOTHING: Duplicates = { finds: [], inside: [] };

/** Places, sources, archives and citations entered twice. */
export const useDuplicates = (
  snapshot: TreeSnapshot
): { duplicates: Duplicates; pending: boolean } => {
  const { pending, result } = useAfterFrame(
    useCallback(() => findDuplicates(snapshot), [snapshot])
  );
  return { duplicates: result ?? NOTHING, pending };
};
