import { useRef } from "react";
import type { ReactNode } from "react";

import { useListVirtualizer } from "./use-list-virtualizer";

interface MeasuredListProps<Item> {
  label: string;
  items: readonly Item[];
  itemKey: (item: Item) => string;
  /** Roughly how tall a row is, in pixels, until it is measured. */
  estimate: number;
  renderItem: (item: Item) => ReactNode;
  /** The text of an item that find in page should find, like its name. */
  findText?: (item: Item) => string;
}

const OVERSCAN = 4;

/**
 * Windowed `<ul>` of rows whose height is only known once they are drawn
 * (cards, rows that unfold). Fills its parent and scrolls on its own;
 * `VirtualList` is the one for rows of a known height.
 */
export const MeasuredList = <Item,>({
  label,
  items,
  itemKey,
  estimate,
  renderItem,
  findText,
}: MeasuredListProps<Item>) => {
  const scrollRef = useRef<HTMLDivElement>(null);
  const virtualizer = useListVirtualizer({
    estimateSize: () => estimate,
    findText,
    items,
    overscan: OVERSCAN,
    rowKey: (index) => {
      const item = items[index];
      return item === undefined ? String(index) : itemKey(item);
    },
    scrollRef,
  });
  return (
    <div
      className="urahn-scroll h-full min-h-0"
      data-ring="inset"
      ref={scrollRef}
    >
      <ul
        aria-label={label}
        className="relative m-0 list-none p-0"
        style={{ height: virtualizer.size }}
      >
        {virtualizer.items.map((virtual) => {
          const item = items[virtual.index];
          return item === undefined ? null : (
            <li
              className="absolute inset-x-0 top-0"
              data-found={virtual.found ? "" : undefined}
              key={itemKey(item)}
              ref={(element) => virtualizer.measure(virtual.index, element)}
              style={{ transform: `translateY(${virtual.start}px)` }}
            >
              {renderItem(item)}
            </li>
          );
        })}
      </ul>
    </div>
  );
};
