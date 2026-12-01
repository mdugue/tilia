import { create } from "zustand";

import { branchKey, personNodeId } from "../model/types";
import type { BranchDirection } from "../model/types";

export interface GraphSettings {
  includeSiblings: boolean;
  includePartners: boolean;
}

interface GraphViewState extends GraphSettings {
  /** Branches opened beyond / closed inside the generation limits. */
  expanded: ReadonlySet<string>;
  collapsed: ReadonlySet<string>;
  /** The focus person those branches were opened and closed for. */
  branchesOf: string | null;
  /** Node that should keep its place on screen across the next layout. */
  anchorNodeId: string | null;
  /** The union the side panel shows instead of the focus person. */
  unionId: string | null;
  /** Phone: whether the details sheet of the focus person is up. */
  detailsOpen: boolean;
}

/**
 * How far the tree reaches from the focus person before anything is opened
 * at its edges. Not a setting: to look further, a branch is opened where
 * it ends, or another person is made the focus.
 */
export const GENERATIONS = { down: 2, up: 3 } as const;

export const DEFAULT_SETTINGS: GraphSettings = {
  includePartners: false,
  includeSiblings: false,
};

const STORAGE_KEY = "tilia.graph.settings";

/** Accepts whatever is in storage and falls back field by field. */
export const parseSettings = (
  raw: string | null | undefined
): GraphSettings => {
  let stored: Partial<Record<keyof GraphSettings, unknown>> = {};
  try {
    const parsed: unknown = JSON.parse(raw ?? "{}");
    if (typeof parsed === "object" && parsed !== null) {
      stored = parsed;
    }
  } catch {
    // Unreadable storage: use the defaults.
  }
  return {
    includePartners: stored.includePartners === true,
    includeSiblings: stored.includeSiblings === true,
  };
};

/** No branch opened or closed by hand. */
export const NO_KEYS: ReadonlySet<string> = new Set();

export const useGraphView = create<GraphViewState>(() => ({
  ...parseSettings(globalThis.localStorage?.getItem(STORAGE_KEY)),
  anchorNodeId: null,
  branchesOf: null,
  collapsed: NO_KEYS,
  detailsOpen: false,
  expanded: NO_KEYS,
  unionId: null,
}));

const updateSettings = (patch: Partial<GraphSettings>): void => {
  useGraphView.setState({ ...patch, anchorNodeId: null });
  const { includeSiblings, includePartners } = useGraphView.getState();
  globalThis.localStorage?.setItem(
    STORAGE_KEY,
    JSON.stringify({ includePartners, includeSiblings })
  );
};

export const setIncludeSiblings = (includeSiblings: boolean): void => {
  updateSettings({ includeSiblings });
};

export const setIncludePartners = (includePartners: boolean): void => {
  updateSettings({ includePartners });
};

const without = (keys: ReadonlySet<string>, key: string): Set<string> => {
  const next = new Set(keys);
  next.delete(key);
  return next;
};

/**
 * Opens (`open`) or closes one person's parents / children branch; the
 * person keeps their place on screen.
 */
export const setBranch = (
  direction: BranchDirection,
  personId: string,
  open: boolean
): void => {
  const key = branchKey(direction, personId);
  const { expanded, collapsed } = useGraphView.getState();
  useGraphView.setState({
    anchorNodeId: personNodeId(personId),
    collapsed: open ? without(collapsed, key) : new Set(collapsed).add(key),
    expanded: open ? new Set(expanded).add(key) : without(expanded, key),
  });
};

/** Forgets the opened and closed branches; `focusId` starts a new tree. */
export const resetExpansion = (focusId?: string): void => {
  useGraphView.setState({
    anchorNodeId: null,
    ...(focusId === undefined ? {} : { branchesOf: focusId, unionId: null }),
    collapsed: NO_KEYS,
    expanded: NO_KEYS,
  });
};

/** Shows a union in the side panel; `null` gives it back to the person. */
export const selectUnion = (unionId: string | null): void => {
  useGraphView.setState({ unionId });
};

export const setDetailsOpen = (detailsOpen: boolean): void => {
  useGraphView.setState({ detailsOpen });
};
