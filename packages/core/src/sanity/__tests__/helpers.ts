import { runSanityChecks } from "..";
import type { SanityCode, SanityOptions } from "..";
import { jdn } from "../../kinship/__tests__/fixture";
import type { TreeSnapshot } from "../../snapshot/types";

export const TODAY = jdn(2026, 1, 1);

/** Options that silence the noisy info-level checks. */
export const QUIET: SanityOptions = {
  includeDuplicates: false,
  includeMissingSources: false,
  todayJdn: TODAY,
};

/** Ids of all issues of one code. */
export const idsOf = (
  snapshot: TreeSnapshot,
  code: SanityCode,
  options: SanityOptions = QUIET
): string[] =>
  runSanityChecks(snapshot, options)
    .filter((issue) => issue.code === code)
    .map((issue) => issue.id);

/** All issue ids of a run. */
export const allIds = (
  snapshot: TreeSnapshot,
  options: SanityOptions = QUIET
): string[] => runSanityChecks(snapshot, options).map((issue) => issue.id);
