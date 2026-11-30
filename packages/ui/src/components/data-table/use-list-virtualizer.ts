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
  rangeExtractor?: (range: {
    startIndex: number;
    endIndex: number;
    overscan: number;
    count: number;
  }) => number[];
}

/** The one place that talks to TanStack Virtual. */
export const useListVirtualizer = ({
  count,
  scrollRef,
  estimateSize,
  overscan,
  offset = 0,
  rangeExtractor,
}: ListVirtualizerOptions): Virtualizer<HTMLDivElement, Element> =>
  // oxlint-disable-next-line react/incompatible-library -- TanStack Virtual hands out fresh functions on purpose; its consumers here are not memoised
  useVirtualizer({
    count,
    estimateSize,
    getScrollElement: () => scrollRef.current,
    overscan,
    ...(rangeExtractor ? { rangeExtractor } : {}),
    scrollMargin: offset,
    scrollPaddingStart: offset,
  });
