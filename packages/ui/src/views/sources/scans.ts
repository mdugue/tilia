import { targetKey } from "@urahn/core";
import type { Citation, MediaItem, MediaLink, TreeSnapshot } from "@urahn/core";

export interface Scan {
  item: MediaItem;
  /** Its link to the source; `null` for a file only a citation has. */
  link: MediaLink | null;
}

export const mediaLinksOf = (
  snapshot: TreeSnapshot,
  kind: "source" | "citation",
  id: string
): readonly MediaLink[] =>
  snapshot.mediaLinksByTarget.get(targetKey(kind, id)) ?? [];

/** The files of a source, then those only its citations have, each once. */
export const scansOf = (
  snapshot: TreeSnapshot,
  sourceId: string,
  citations: readonly Citation[]
): Scan[] => {
  const scans = new Map<string, Scan>();
  const take = (mediaId: string, link: MediaLink | null) => {
    const item = snapshot.media.get(mediaId);
    if (item && !scans.has(mediaId)) {
      scans.set(mediaId, { item, link });
    }
  };
  for (const link of mediaLinksOf(snapshot, "source", sourceId)) {
    take(link.mediaId, link);
  }
  for (const citation of citations) {
    for (const link of mediaLinksOf(snapshot, "citation", citation.id)) {
      take(link.mediaId, null);
    }
  }
  return [...scans.values()];
};
