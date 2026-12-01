import { create } from "zustand";

import type { RecordSection } from "./router";

/** A register whose records can be paged through from a record's page. */
export type ListSection = "persons" | RecordSection;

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

/** Forgets every remembered order, e.g. when another project is opened. */
export const resetLists = (): void => {
  useLists.setState({ order: {} });
};

export interface Neighbours {
  previous: string | null;
  next: string | null;
}

/**
 * The records before and after `id`, in the order of the register the user
 * came from. A record opened from elsewhere is not in that order; then
 * `fallback` supplies the register's default order.
 */
export const neighboursOf = (
  id: string,
  remembered: readonly string[] | undefined,
  fallback: () => readonly string[]
): Neighbours => {
  const order = remembered?.includes(id) ? remembered : fallback();
  const index = order.indexOf(id);
  if (index === -1) {
    return { next: null, previous: null };
  }
  return {
    next: order[index + 1] ?? null,
    previous: order[index - 1] ?? null,
  };
};
