import { runSanityChecks } from "@urahn/core";
import type { SanityIssue, SanityOptions, TreeSnapshot } from "@urahn/core";
import { useCallback } from "react";

import { useAfterFrame } from "./use-after-frame";

const NO_ISSUES: SanityIssue[] = [];

/** What the checks find; `options` must be referentially stable (memoised). */
export const useSanityIssues = (
  snapshot: TreeSnapshot,
  options: SanityOptions
): { issues: SanityIssue[]; pending: boolean } => {
  const { pending, result } = useAfterFrame(
    useCallback(() => runSanityChecks(snapshot, options), [snapshot, options])
  );
  return { issues: result ?? NO_ISSUES, pending };
};
