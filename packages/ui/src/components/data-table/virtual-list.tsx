import { useMemo, useRef } from "react";
import type { ReactNode } from "react";

import { useRowGlide } from "./row-glide";
import { useListVirtualizer } from "./use-list-virtualizer";
import { useReveal } from "./use-reveal";

interface VirtualListProps<Item> {
  label: string;
  items: readonly Item[];
  itemKey: (item: Item) => string;
  /** Pixels; a function for lists that mix row kinds (e.g. group headers). */
  itemHeight: number | ((item: Item) => number);
  /**
   * The rows are as tall as what they show (cards, rows that unfold);
   * `itemHeight` is then roughly how tall, until a row is drawn.
   */
  isMeasured?: boolean;
  /**
   * Under which the list finds its place again, its label by default;
   * `null` for one that starts at the top each time.
   */
  restoreKey?: string | null;
  renderItem: (item: Item, index: number) => ReactNode;
  className?: string;
  /** Changes when the items are narrowed or sorted by a click (`useRowGlide`). */
  glideKey?: unknown;
  /**
   * The text of an item that find in page (Cmd/Ctrl+F) should find, like
   * its name: items that are not rendered are found too.
   */
  findText?: (item: Item) => string;
  /** The item brought into view, by its key; only where all are as tall. */
  selectedKey?: string | null;
}

const OVERSCAN = 8;

/** Windowed `<ul>` that fills its parent and scrolls on its own. */
export const VirtualList = <Item,>({
  label,
  items,
  itemKey,
  itemHeight,
  isMeasured = false,
  restoreKey = label,
  renderItem,
  className = "",
  glideKey,
  findText,
  selectedKey = null,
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
    estimateSize: (index) =>
      typeof sizes === "number" ? sizes : (sizes[index] ?? 0),
    findText,
    items,
    overscan: OVERSCAN,
    // Back from a record, the list stands where it was left.
    restoreKey: restoreKey ?? undefined,
    rowKey: isMeasured
      ? (index) => {
          const item = items[index];
          return item === undefined ? String(index) : itemKey(item);
        }
      : undefined,
    scrollRef,
    sizes,
  });
  const isEven = typeof itemHeight === "number";
  useReveal({
    height: isEven ? itemHeight : 0,
    indexOf: (key) => items.findIndex((item) => itemKey(item) === key),
    label,
    scrollRef,
    selectedId: isEven ? selectedKey : null,
    virtualizer,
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
              data-glide={itemKey(item)}
              ref={
                isMeasured
                  ? (element) => virtualizer.measure(virtual.index, element)
                  : undefined
              }
              style={{
                height: isMeasured ? undefined : virtual.size,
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
