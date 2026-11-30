import { useEffect, useMemo, useRef } from "react";
import type { ReactNode } from "react";

import { useListVirtualizer } from "./use-list-virtualizer";

interface VirtualListProps<Item> {
  label: string;
  items: readonly Item[];
  itemKey: (item: Item) => string;
  /** Pixels; a function for lists that mix row kinds (e.g. group headers). */
  itemHeight: number | ((item: Item) => number);
  renderItem: (item: Item, index: number) => ReactNode;
  className?: string;
}

const OVERSCAN = 8;

/** Windowed `<ul>` that fills its parent and scrolls on its own. */
export const VirtualList = <Item,>({
  label,
  items,
  itemKey,
  itemHeight,
  renderItem,
  className = "",
}: VirtualListProps<Item>) => {
  const scrollRef = useRef<HTMLDivElement>(null);
  const sizes = useMemo(
    () =>
      typeof itemHeight === "number"
        ? itemHeight
        : items.map((item) => itemHeight(item)),
    [items, itemHeight]
  );
  const virtualizer = useListVirtualizer({
    count: items.length,
    estimateSize: (index) =>
      typeof sizes === "number" ? sizes : (sizes[index] ?? 0),
    overscan: OVERSCAN,
    scrollRef,
  });

  // Heights are cached per index: re-measure when they can have changed.
  useEffect(() => {
    if (sizes !== 0) {
      virtualizer.measure();
    }
  }, [sizes, virtualizer]);

  return (
    <div className={`tilia-scroll h-full min-h-0 ${className}`} ref={scrollRef}>
      <ul
        aria-label={label}
        className="relative m-0 list-none p-0"
        style={{ height: virtualizer.getTotalSize() }}
      >
        {virtualizer.getVirtualItems().map((virtual) => {
          const item = items[virtual.index];
          if (item === undefined) {
            return null;
          }
          return (
            <li
              className="absolute inset-x-0 top-0"
              key={itemKey(item)}
              style={{
                height: virtual.size,
                transform: `translateY(${virtual.start}px)`,
              }}
            >
              {renderItem(item, virtual.index)}
            </li>
          );
        })}
      </ul>
    </div>
  );
};
