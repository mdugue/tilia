import { useCallback, useEffect, useState } from "react";

import { isRecord } from "../../lib/stored";
import { sameState } from "../../state/draft-steps";

/** Where a choice of Gestalten lies on this device, as text. */
export interface Slot {
  get: () => string | null | undefined;
  set: (raw: string) => void;
  /** Hears of every change, also one from another page or tab. */
  subscribe: (listener: () => void) => () => void;
}

/**
 * `next`, made of the parts of `before` that say the same: what was worked
 * out from a part that did not change stays as it is.
 */
export const reused = <T>(before: T, next: T): T => {
  if (sameState(before, next)) {
    return before;
  }
  if (!(isRecord(before) && isRecord(next))) {
    return next;
  }
  return {
    ...next,
    ...Object.fromEntries(
      Object.entries(next).map(([key, value]) => [
        key,
        reused(before[key], value),
      ])
    ),
  };
};

/**
 * What lies in `slot`, and how it changes: saved at once. A change still
 * counts once the page that offered it is gone, since "undo" outlives it,
 * and the page then on screen hears of it. While it says the same the value
 * stays the same object, so a poster is not laid out again.
 */
export const useSlot = <T>(
  slot: Slot,
  parse: (raw: string | null | undefined) => T
): [T, (change: (before: T) => T) => void] => {
  const [held, setHeld] = useState(() => ({ slot, value: parse(slot.get()) }));
  let { value } = held;
  if (held.slot !== slot) {
    value = reused(value, parse(slot.get()));
    setHeld({ slot, value });
  }
  useEffect(
    () =>
      slot.subscribe(() => {
        const next = parse(slot.get());
        setHeld((before) => {
          const now = reused(before.value, next);
          // Another slot may have been turned to meanwhile.
          return before.slot !== slot || now === before.value
            ? before
            : { slot, value: now };
        });
      }),
    [slot, parse]
  );
  const change = useCallback(
    (update: (before: T) => T): void => {
      // "Undo" may come once the page has turned to another slot.
      setHeld((before) =>
        before.slot === slot ? { slot, value: update(before.value) } : before
      );
      slot.set(JSON.stringify(update(parse(slot.get()))));
    },
    [slot, parse]
  );
  return [value, change];
};
