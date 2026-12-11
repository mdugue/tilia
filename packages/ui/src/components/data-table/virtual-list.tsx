import { useMemo, useRef } from "react";
import type { ReactNode } from "react";

import { GLIDE_ATTRIBUTE, useRowGlide } from "./row-glide";
import { useListVirtualizer } from "./use-list-virtualizer";

interface VirtualListProps<Item> {
  label: string;
  items: readonly Item[];
  itemKey: (item: Item) => string;
  /** Pixels; a function for lists that mix row kinds (e.g. group headers). */
  itemHeight: number | ((item: Item) => number);
  renderItem: (item: Item, index: number) => ReactNode;
  className?: string;
  /** Changes when the items are narrowed or sorted by a click (`useRowGlide`). */
  glideKey?: unknown;
  /**
   * The text of an item that find in page (Cmd/Ctrl+F) should find, like
   * its name: items that are not rendered are found too.
   */
  findText?: (item: Item) => string;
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
  glideKey,
  findText,
}: VirtualListProps<Item>) => {
  const scrollRef = useRef<HTMLDivElement>(null);
  useRowGlide(scrollRef, glideKey);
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
    findText: findText
      ? (index) => {
          const item = items[index];
          return item === undefined ? "" : findText(item);
        }
      : undefined,
    overscan: OVERSCAN,
    // Back from a record, the list stands where it was left.
    restoreKey: label,
    scrollRef,
  });

  return (
    <div
      className={`urahn-scroll h-full min-h-0 ${className}`}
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
          if (item === undefined) {
            return null;
          }
          return (
            <li
              className="absolute inset-x-0 top-0"
              data-found={virtual.found ? "" : undefined}
              key={itemKey(item)}
              {...{ [GLIDE_ATTRIBUTE]: itemKey(item) }}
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
