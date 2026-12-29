import { useLayoutEffect, useRef } from "react";
import type { RefObject } from "react";

import { listPlace } from "./use-list-virtualizer";
import type { useListVirtualizer } from "./use-list-virtualizer";

/**
 * List–detail: the selected record is brought into view. A list that was open
 * before stays where it was left as long as that shows the record.
 *
 * Done before the list is seen, and its rows are drawn at once: who flies to
 * their row (`views/tree/carry.ts`) has to find it where it stays.
 */
export const useReveal = ({
  selectedId,
  indexOf,
  height,
  header = 0,
  label,
  scrollRef,
  virtualizer,
}: {
  /** `null` where the list stays where it is. */
  selectedId: string | null;
  indexOf: (id: string) => number;
  /** Of a row. */
  height: number;
  /** What lies over the first rows. */
  header?: number;
  /** The name its place is kept under. */
  label: string;
  scrollRef: RefObject<HTMLElement | null>;
  virtualizer: Pick<ReturnType<typeof useListVirtualizer>, "scrollToIndex">;
}): void => {
  const revealed = useRef<string | null>(null);
  const restored = useRef(listPlace(label));
  useLayoutEffect(() => {
    if (!selectedId || revealed.current === selectedId) {
      return;
    }
    const index = indexOf(selectedId);
    if (index === -1) {
      return;
    }
    revealed.current = selectedId;
    const place = restored.current;
    restored.current = undefined;
    const top = index * height;
    const inView =
      place !== undefined &&
      top >= place.offset &&
      top + height <= place.offset + place.height - header;
    if (!inView) {
      virtualizer.scrollToIndex(index, { align: "center" });
      // The event itself comes with the next frame, and the rows with it.
      scrollRef.current?.dispatchEvent(new Event("scroll"));
    }
  });
};
