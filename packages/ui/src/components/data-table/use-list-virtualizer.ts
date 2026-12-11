import { createVirtualizer } from "@ui-sdk/core";
import type { VirtualAlign, VirtualItem, Virtualizer } from "@ui-sdk/core";
import { useLayoutEffect, useState, useSyncExternalStore } from "react";
import type { RefObject } from "react";

interface ListVirtualizerOptions<Item> {
  /** The rows. A new array tells the virtualizer they changed. */
  items: readonly Item[];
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
  /** A row that stays mounted while it is scrolled away, like the tab stop. */
  keepIndex?: number;
  /** Stable key of a measured row, so its size follows it when the list changes. */
  rowKey?: (index: number) => string;
  /**
   * The text of a row worth finding (a name, a title). With it, the
   * browser's find in page (Cmd/Ctrl+F) also finds rows that are not
   * rendered, and the list scrolls to the one it matched.
   */
  findText?: (item: Item) => string;
  /**
   * Changes when the estimated sizes change without new `items` (a memo of
   * them); the rows are only read anew when this, `items`, `findText` or
   * `keepIndex` changes.
   */
  sizes?: unknown;
}

interface Place {
  offset: number;
  height: number;
}

export interface ListVirtualizer {
  /** The rows to render; `start` counts from the first row, without `offset`. */
  items: readonly VirtualItem[];
  /** Height of all rows together, without `offset`. */
  size: number;
  scrollToIndex: (
    index: number,
    options?: { align?: VirtualAlign; behavior?: ScrollBehavior }
  ) => void;
  /** For the ref of a row whose height is not known in advance. */
  measure: (index: number, element: HTMLElement | null) => () => void;
}

const places = new Map<string, Place>();

/** Where the list was left in this session, if it was open (see `restoreKey`). */
export const listPlace = (restoreKey: string): Place | undefined =>
  places.get(restoreKey);

/** Forgets all places, e.g. when another project is opened. */
export const resetListPlaces = (): void => {
  places.clear();
};

/**
 * The rows that stood in view where the list was left, going by their
 * estimated sizes. Until the scroller is connected the virtualizer knows no
 * place, so these are kept for the first render: a record that closes can
 * only return into a row that is there from the start.
 */
const rowsAtPlace = <Item>(options: ListVirtualizerOptions<Item>): number[] => {
  const place = options.restoreKey ? places.get(options.restoreKey) : undefined;
  if (!place) {
    return [];
  }
  const rows: number[] = [];
  let top = options.offset ?? 0;
  for (let index = 0; index < options.items.length; index += 1) {
    const bottom = top + options.estimateSize(index);
    if (top >= place.offset + place.height) {
      break;
    }
    if (bottom > place.offset) {
      rows.push(index);
    }
    top = bottom;
  }
  return rows;
};

const createList = <Item>(initial: ListVirtualizerOptions<Item>) => {
  let latest = initial;
  let restored = rowsAtPlace(initial);
  const virtual = createVirtualizer({
    count: () => latest.items.length,
    estimate: (index) => latest.estimateSize(index),
    keep: () => {
      const { keepIndex } = latest;
      return keepIndex === undefined ||
        keepIndex < 0 ||
        restored.includes(keepIndex)
        ? restored
        : [...restored, keepIndex];
    },
    findable: initial.findText
      ? (index) => {
          const item = latest.items[index];
          return item === undefined ? "" : (latest.findText?.(item) ?? "");
        }
      : undefined,
    key: (index) => latest.rowKey?.(index) ?? String(index),
    overscan: initial.overscan,
    scrollMargin: initial.offset ?? 0,
  });
  let snapshot = { items: virtual.items(), size: virtual.size() };
  const listeners = new Set<() => void>();
  // The total height changes with the row count even when the rows in view stay.
  const sync = () => {
    const items = virtual.items();
    const size = virtual.size();
    if (items === snapshot.items && size === snapshot.size) {
      return;
    }
    snapshot = { items, size };
    for (const listener of listeners) {
      listener();
    }
  };
  virtual.subscribe(sync);
  return {
    /** The scroller is connected: from here on it says which rows show. */
    connected: () => {
      if (restored.length > 0) {
        restored = [];
        virtual.refresh();
        sync();
      }
    },
    measure: (index: number, element: HTMLElement | null) =>
      virtual.measure(index, element),
    scrollToIndex: (
      index: number,
      scrollOptions?: { align?: VirtualAlign; behavior?: ScrollBehavior }
    ) => {
      virtual.scrollToIndex(index, scrollOptions);
    },
    snapshot: () => snapshot,
    subscribe: (listener: () => void) => {
      listeners.add(listener);
      return () => {
        listeners.delete(listener);
      };
    },
    /**
     * The virtualizer reads rows lazily; tell it when they changed. Not on
     * every render: a refresh also reads the find text of every row, and a
     * scroll renders the list again with the same rows.
     */
    update: (options: ListVirtualizerOptions<Item>) => {
      const changed =
        options.items !== latest.items ||
        options.findText !== latest.findText ||
        options.keepIndex !== latest.keepIndex ||
        options.sizes !== latest.sizes;
      latest = options;
      if (changed) {
        virtual.refresh();
      }
      sync();
    },
    virtual,
  };
};

/** Connects the scroller, at the place the list was left, and remembers where it goes. */
const connectList = (
  virtual: Virtualizer,
  scroller: HTMLElement,
  restoreKey: string | undefined,
  findable: boolean
): (() => void) => {
  const place = restoreKey ? places.get(restoreKey) : undefined;
  if (place) {
    scroller.scrollTop = place.offset;
  }
  const disconnect = virtual.connect(scroller, { findable });
  if (!restoreKey) {
    return disconnect;
  }
  const remember = () => {
    if (scroller.clientHeight > 0) {
      places.set(restoreKey, {
        height: scroller.clientHeight,
        offset: scroller.scrollTop,
      });
    }
  };
  remember();
  scroller.addEventListener("scroll", remember, { passive: true });
  return () => {
    scroller.removeEventListener("scroll", remember);
    disconnect();
  };
};

/** The one place that talks to the ui-sdk virtualizer. */
export const useListVirtualizer = <Item>(
  options: ListVirtualizerOptions<Item>
): ListVirtualizer => {
  const { scrollRef, restoreKey } = options;
  const findable = options.findText !== undefined;
  // The first render needs the full height, so that the place can be restored.
  // oxlint-disable-next-line react/hook-use-state -- one virtualizer per list, never set again; `update` hands it the later options
  const [list] = useState(() => createList(options));

  // Also sees what moved before anyone listened: rows measured in a commit.
  const snapshot = useSyncExternalStore(list.subscribe, list.snapshot);

  // The snapshot stays as it is when nothing moved, so this does not loop.
  useLayoutEffect(() => {
    list.update(options);
  });

  // In a layout effect, so that the rows in view are in the first paint.
  useLayoutEffect(() => {
    const scroller = scrollRef.current;
    const disconnect = scroller
      ? connectList(list.virtual, scroller, restoreKey, findable)
      : undefined;
    list.connected();
    return () => {
      disconnect?.();
    };
  }, [list, scrollRef, restoreKey, findable]);

  return {
    items: snapshot.items,
    measure: list.measure,
    scrollToIndex: list.scrollToIndex,
    size: snapshot.size,
  };
};
