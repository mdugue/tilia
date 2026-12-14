import { targetKey } from "@urahn/core";
import type { TreeSnapshot } from "@urahn/core";

import type { Target } from "./target-label";

/**
 * The citation last linked anywhere in the tree that does not prove this
 * statement yet: where a whole chart is typed up, the next statement
 * usually comes from the same place (ids are UUIDv7, so the newest link
 * has the largest id).
 */
export const lastUsedCitation = (
  snapshot: TreeSnapshot,
  target: Target
): string | null => {
  const here = new Set(
    (
      snapshot.citationLinksByTarget.get(targetKey(target.kind, target.id)) ??
      []
    ).map((link) => link.citationId)
  );
  let newest: { id: string; citationId: string } | null = null;
  for (const links of snapshot.citationLinksByCitation.values()) {
    for (const link of links) {
      if (
        !here.has(link.citationId) &&
        snapshot.citations.has(link.citationId) &&
        (!newest || link.id > newest.id)
      ) {
        newest = link;
      }
    }
  }
  return newest?.citationId ?? null;
};
