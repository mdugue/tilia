import type { Citation, MediaItem, MediaLink } from "@urahn/core";
import { useCallback, useMemo, useRef, useState } from "react";
import type { RefObject } from "react";

import { useLinkMedia } from "../../components/panels/link-media";
import { useSnapshot } from "../../state/app";
import { mediaLinksOf, scansOf } from "./scans";
import type { Scan } from "./scans";

/** A scan at a citation: the link that says it shows the entry. */
export interface CitationScan {
  item: MediaItem;
  link: MediaLink;
  /** Its number among the scans of the source, from 1. */
  number: number;
}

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
        mediaLinksOf(snapshot, "citation", citationId).flatMap((link) => {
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
