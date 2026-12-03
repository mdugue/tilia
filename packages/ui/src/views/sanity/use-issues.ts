import { runSanityChecks } from "@urahn/core";
import type { SanityIssue, SanityOptions, TreeSnapshot } from "@urahn/core";
import { useEffect, useState } from "react";

interface CheckRun {
  snapshot: TreeSnapshot;
  options: SanityOptions;
  issues: SanityIssue[];
}

const NO_ISSUES: SanityIssue[] = [];

/**
 * Runs the checks after the current frame, so a large tree never blocks
 * the view from appearing. `pending` is true until the result matches the
 * current snapshot and options; the previous result stays visible meanwhile.
 * `options` must be referentially stable (memoised).
 */
export const useSanityIssues = (
  snapshot: TreeSnapshot,
  options: SanityOptions
): { issues: SanityIssue[]; pending: boolean } => {
  const [run, setRun] = useState<CheckRun | null>(null);
  useEffect(() => {
    const handle = setTimeout(() => {
      setRun({ issues: runSanityChecks(snapshot, options), options, snapshot });
    }, 0);
    return () => {
      clearTimeout(handle);
    };
  }, [snapshot, options]);
  const current = run?.snapshot === snapshot && run.options === options;
  return { issues: run?.issues ?? NO_ISSUES, pending: !current };
};
