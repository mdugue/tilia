import { create } from "zustand";

import type { GraphNode } from "../layout/scene";
import { branchKey, personNodeId, unionNodeId } from "../model/types";
import type { BranchDirection } from "../model/types";

export interface GraphSettings {
  up: number;
  down: number;
  includeSiblings: boolean;
  includePartners: boolean;
}

export type GraphSelection =
  | { kind: "person"; personId: string }
  | { kind: "union"; familyId: string };

interface GraphViewState extends GraphSettings {
  /** Branches opened beyond / closed inside the generation limits. */
  expanded: ReadonlySet<string>;
  collapsed: ReadonlySet<string>;
  /** The focus person those branches were opened and closed for. */
  branchesOf: string | null;
  selection: GraphSelection | null;
  /** Node that should keep its place on screen across the next layout. */
  anchorNodeId: string | null;
}

export const GENERATION_LIMITS = { max: 12, min: 0 } as const;
export const DEFAULT_SETTINGS: GraphSettings = {
  down: 2,
  includePartners: false,
  includeSiblings: false,
  up: 3,
};

const STORAGE_KEY = "tilia.graph.settings";

const clamp = (value: unknown, fallback: number): number =>
  typeof value === "number" && Number.isInteger(value)
    ? Math.min(GENERATION_LIMITS.max, Math.max(GENERATION_LIMITS.min, value))
    : fallback;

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
    down: clamp(stored.down, DEFAULT_SETTINGS.down),
    includePartners: stored.includePartners === true,
    includeSiblings: stored.includeSiblings === true,
    up: clamp(stored.up, DEFAULT_SETTINGS.up),
  };
};

/** No branch opened or closed by hand. */
export const NO_KEYS: ReadonlySet<string> = new Set();

export const useGraphView = create<GraphViewState>(() => ({
  ...parseSettings(globalThis.localStorage?.getItem(STORAGE_KEY)),
  anchorNodeId: null,
  branchesOf: null,
  collapsed: NO_KEYS,
  expanded: NO_KEYS,
  selection: null,
}));

const updateSettings = (patch: Partial<GraphSettings>): void => {
  useGraphView.setState({ ...patch, anchorNodeId: null });
  const { up, down, includeSiblings, includePartners } =
    useGraphView.getState();
  globalThis.localStorage?.setItem(
    STORAGE_KEY,
    JSON.stringify({ down, includePartners, includeSiblings, up })
  );
};

export const stepGenerations = (
  direction: BranchDirection,
  delta: number
): void => {
  const current = useGraphView.getState()[direction];
  updateSettings({ [direction]: clamp(current + delta, current) });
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
    ...(focusId === undefined ? {} : { branchesOf: focusId }),
    collapsed: NO_KEYS,
    expanded: NO_KEYS,
  });
};

export const selectInGraph = (selection: GraphSelection | null): void => {
  useGraphView.setState({ selection });
};

/** The id of the selected node, if any. */
export const nodeIdOf = (selection: GraphSelection | null): string | null => {
  if (!selection) {
    return null;
  }
  return selection.kind === "person"
    ? personNodeId(selection.personId)
    : unionNodeId(selection.familyId);
};

export const selectNode = (node: GraphNode): void => {
  selectInGraph(
    node.kind === "person"
      ? { kind: "person", personId: node.person.personId }
      : { familyId: node.union.familyId, kind: "union" }
  );
};
