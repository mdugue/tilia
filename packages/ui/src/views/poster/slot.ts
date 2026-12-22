import { useCallback, useEffect, useState } from "react";

import { isRecord } from "../../lib/stored";

/** Where a choice of Gestalten lies on this device, as text. */
export interface Slot {
  get: () => string | null | undefined;
  set: (raw: string) => void;
  /** Hears of every change, also one from another page or tab. */
  subscribe: (listener: () => void) => () => void;
}

/** Whether two choices say the same; one left out says what `undefined` does. */
export const sameChoice = (one: unknown, other: unknown): boolean => {
  if (Object.is(one, other)) {
    return true;
  }
  if (Array.isArray(one) && Array.isArray(other)) {
    return (
      one.length === other.length &&
      one.every((item, index) => sameChoice(item, other[index]))
    );
  }
  if (!(isRecord(one) && isRecord(other))) {
    return false;
  }
  return [...new Set([...Object.keys(one), ...Object.keys(other)])].every(
    (key) => sameChoice(one[key], other[key])
  );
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
    const next = parse(slot.get());
    value = sameChoice(value, next) ? value : next;
    setHeld({ slot, value });
  }
  useEffect(
    () =>
      slot.subscribe(() => {
        const next = parse(slot.get());
        setHeld((before) =>
          // Another slot was turned to meanwhile.
          before.slot !== slot || sameChoice(before.value, next)
            ? before
            : { slot, value: next }
        );
      }),
    [slot, parse]
  );
  const change = useCallback(
    (update: (before: T) => T): void => {
      setHeld((before) => ({ ...before, value: update(before.value) }));
      slot.set(JSON.stringify(update(parse(slot.get()))));
    },
    [slot, parse]
  );
  return [value, change];
};
