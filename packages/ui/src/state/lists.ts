import { create } from "zustand";

import type { ListSection } from "./router";

interface ListState {
  /** Record ids as the register last showed them: filtered and sorted. */
  order: Partial<Record<ListSection, readonly string[]>>;
}

export const useLists = create<ListState>(() => ({ order: {} }));

const sameIds = (a: readonly string[], b: readonly string[]): boolean =>
  a.length === b.length && a.every((id, index) => id === b[index]);

/** Called by a register whenever the rows it shows change. */
export const rememberOrder = (
  section: ListSection,
  ids: readonly string[]
): void => {
  const known = useLists.getState().order[section];
  if (known && sameIds(known, ids)) {
    return;
  }
  useLists.setState((state) => ({
    order: { ...state.order, [section]: ids },
  }));
};

const resets: (() => void)[] = [];

/**
 * Search and filters of a register that outlive the register itself, so
 * they are still set on the way back from a record. Forgotten with the
 * project, like the remembered order.
 */
export const createListState = <State extends object>(initial: State) => {
  const store = create<State>(() => initial);
  resets.push(() => {
    store.setState(initial, true);
  });
  return store;
};

/** Forgets every register's order and filters when another project opens. */
export const resetLists = (): void => {
  useLists.setState({ order: {} });
  for (const reset of resets) {
    reset();
  }
};

const defaultOrders = new WeakMap<object, Map<string, readonly string[]>>();

/**
 * A register's default order, built once per snapshot: every record page
 * that was not reached from its register asks for it, on each page turn.
 */
export const defaultOrderOf = (
  snapshot: object,
  key: string,
  build: () => readonly string[]
): readonly string[] => {
  const known =
    defaultOrders.get(snapshot) ?? new Map<string, readonly string[]>();
  defaultOrders.set(snapshot, known);
  const order = known.get(key) ?? build();
  known.set(key, order);
  return order;
};

export interface Neighbours {
  previous: string | null;
  next: string | null;
}

const NONE: Neighbours = { next: null, previous: null };

const around = (order: readonly string[], id: string): Neighbours | null => {
  const index = order.indexOf(id);
  return index === -1
    ? null
    : { next: order[index + 1] ?? null, previous: order[index - 1] ?? null };
};

/**
 * The records before and after `id`, in the order of the register the user
 * came from. A record opened from elsewhere is not in that order; then
 * `fallback` supplies the register's default order.
 */
export const neighboursOf = (
  id: string,
  remembered: readonly string[] | undefined,
  fallback: () => readonly string[]
): Neighbours =>
  (remembered ? around(remembered, id) : null) ??
  around(fallback(), id) ??
  NONE;
