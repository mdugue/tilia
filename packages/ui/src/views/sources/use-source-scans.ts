import { targetKey } from "@urahn/core";
import type { Citation, MediaItem, MediaLink, TreeSnapshot } from "@urahn/core";
import { useCallback, useMemo, useRef, useState } from "react";
import type { RefObject } from "react";

import { useLinkMedia } from "../../components/panels/link-media";
import { useSnapshot } from "../../state/app";

export interface Scan {
  item: MediaItem;
  /** Its link to the source; `null` for a file only a citation has. */
  link: MediaLink | null;
}

/** A scan at a citation: the link that says it shows the entry. */
export interface CitationScan {
  item: MediaItem;
  link: MediaLink;
  /** Its number among the scans of the source, from 1. */
  number: number;
}

const linksOf = (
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
  for (const link of linksOf(snapshot, "source", sourceId)) {
    take(link.mediaId, link);
  }
  for (const citation of citations) {
    for (const link of linksOf(snapshot, "citation", citation.id)) {
      take(link.mediaId, null);
    }
  }
  return [...scans.values()];
};

export interface SourceScans {
  scans: readonly Scan[];
  /** The scan the pane shows, and its place among them. */
  shown: Scan | undefined;
  index: number;
  /** Shows a scan, and brings the pane into sight where it stands above. */
  show: (mediaId: string) => void;
  step: (by: number) => void;
  ofCitation: (citationId: string) => CitationScan[];
  add: () => Promise<void>;
  drop: (files: File[]) => Promise<void>;
  busy: boolean;
  pane: RefObject<HTMLElement | null>;
}

/**
 * The scans of a source and which of them is shown. The page holds this,
 * because its citations turn to the scan their entry stands on.
 */
export const useSourceScans = (
  sourceId: string,
  citations: readonly Citation[]
): SourceScans => {
  const snapshot = useSnapshot();
  const { add, busy, drop } = useLinkMedia({ id: sourceId, kind: "source" });
  const [chosen, setChosen] = useState<string | null>(null);
  const pane = useRef<HTMLElement>(null);
  const scans = useMemo(
    () => scansOf(snapshot, sourceId, citations),
    [snapshot, sourceId, citations]
  );
  const numbers = useMemo(
    () => new Map(scans.map((scan, index) => [scan.item.id, index + 1])),
    [scans]
  );
  const shown = scans.find((scan) => scan.item.id === chosen) ?? scans[0];
  const index = shown ? scans.indexOf(shown) : 0;
  // The first new scan is shown, picked or dropped.
  const showFirst = async (adding: Promise<string[]>) => {
    const [first] = await adding;
    if (first) {
      setChosen(first);
    }
  };
  return {
    add: async () => {
      await showFirst(add());
    },
    busy,
    drop: async (files) => {
      // One import at a time, as with the button: a second one would not
      // see the links the first is still making.
      if (!busy) {
        await showFirst(drop(files));
      }
    },
    index,
    ofCitation: useCallback(
      (citationId) =>
        linksOf(snapshot, "citation", citationId).flatMap((link) => {
          const item = snapshot.media.get(link.mediaId);
          const number = numbers.get(link.mediaId);
          return item && number ? [{ item, link, number }] : [];
        }),
      [snapshot, numbers]
    ),
    pane,
    scans,
    show: (mediaId) => {
      setChosen(mediaId);
      pane.current?.scrollIntoView({ block: "nearest" });
    },
    shown,
    step: (by) => {
      setChosen(scans[index + by]?.item.id ?? null);
    },
  };
};
