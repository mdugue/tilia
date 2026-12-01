import { useVirtualizer } from "@tanstack/react-virtual";
import type { Virtualizer } from "@tanstack/react-virtual";
import type { RefObject } from "react";

interface ListVirtualizerOptions {
  count: number;
  scrollRef: RefObject<HTMLDivElement | null>;
  estimateSize: (index: number) => number;
  overscan: number;
  /** Pixels above the first row inside the scroll element (sticky header). */
  offset?: number;
  /**
   * Names the list. A list that is opened again shows the same rows at once,
   * where it was left: coming back from a record feels like going back, and
   * the row is there for the record to morph into.
   */
  restoreKey?: string;
  rangeExtractor?: (range: {
    startIndex: number;
    endIndex: number;
    overscan: number;
    count: number;
  }) => number[];
}

interface Place {
  offset: number;
  rect: { width: number; height: number };
}

const places = new Map<string, Place>();

/** Where the list was left in this session, if it was open (see `restoreKey`). */
export const listPlace = (restoreKey: string): Place | undefined =>
  places.get(restoreKey);

/** Forgets all places, e.g. when another project is opened. */
export const resetListPlaces = (): void => {
  places.clear();
};

/** The one place that talks to TanStack Virtual. */
export const useListVirtualizer = ({
  count,
  scrollRef,
  estimateSize,
  overscan,
  offset = 0,
  rangeExtractor,
  restoreKey,
}: ListVirtualizerOptions): Virtualizer<HTMLDivElement, Element> => {
  const place = restoreKey ? places.get(restoreKey) : undefined;
  // oxlint-disable-next-line react/incompatible-library -- TanStack Virtual hands out fresh functions on purpose; its consumers here are not memoised
  return useVirtualizer({
    count,
    estimateSize,
    getScrollElement: () => scrollRef.current,
    // Rows on the first paint, before the scroll element is measured.
    initialOffset: place?.offset ?? 0,
    initialRect: place?.rect ?? {
      height: globalThis.innerHeight ?? 0,
      width: globalThis.innerWidth ?? 0,
    },
    onChange: (instance) => {
      if (restoreKey && instance.scrollRect && instance.scrollRect.height > 0) {
        places.set(restoreKey, {
          offset: instance.scrollOffset ?? 0,
          rect: instance.scrollRect,
        });
      }
    },
    overscan,
    ...(rangeExtractor ? { rangeExtractor } : {}),
    scrollMargin: offset,
    scrollPaddingStart: offset,
  });
};
