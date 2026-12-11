import { targetKey } from "@urahn/core";
import type { TreeSnapshot } from "@urahn/core";

import { citationLinksOfPerson } from "./claims";

const PANEL_IDS = ["media", "sources", "notes"] as const;
type PanelId = (typeof PANEL_IDS)[number];

/** How many entries each panel of a person holds, for the tab labels. */
export const panelCounts = (
  snapshot: TreeSnapshot,
  personId: string
): Record<PanelId, number> => {
  const key = targetKey("person", personId);
  return {
    media: snapshot.mediaLinksByTarget.get(key)?.length ?? 0,
    notes: snapshot.notesByTarget.get(key)?.length ?? 0,
    sources: citationLinksOfPerson(snapshot, personId).length,
  };
};
