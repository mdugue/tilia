import { createLocalStorage } from "@ui-sdk/core";
import type { Locale } from "@urahn/core";
import { useMemo } from "react";
import { create } from "zustand";

import { storedRecord } from "../../../lib/stored";
import { currentRoute, navigate, useRoute } from "../../../state/router";
import type { Route, TreeLook } from "../../../state/router";
import { STORAGE_KEYS } from "../../../state/storage-keys";
import { branchKey, personNodeId, unionNodeId } from "../model/types";
import type { BranchDirection, GraphModelOptions } from "../model/types";

interface GraphSettings {
  includeSiblings: boolean;
  includePartners: boolean;
  /** The circle of each person (godparents, witnesses, neighbours). */
  includeCircle: boolean;
}

interface GraphViewState extends GraphSettings {
  /** Node that should keep its place on screen across the next layout. */
  anchorNodeId: string | null;
  /** The union the life card shows instead of the focus person. */
  unionId: string | null;
  /** The person of the tree's address the union was picked on. */
  unionOf: string | null;
  /** The person node under the pointer. */
  hoveredId: string | null;
  /** The person node that holds the keyboard focus. */
  focusedId: string | null;
  /** Phone: the focus person whose details sheet is up. */
  detailsOf: string | null;
}

/**
 * How far the tree reaches from the focus person before anything is opened
 * at its edges. Not a setting: to look further, a branch is opened where
 * it ends, or another person is made the focus.
 */
export const GENERATIONS = { down: 2, up: 3 } as const;

/**
 * What a person's tree is built from. One place for it, so a tree that is
 * prepared ahead (`graph/prepare.ts`) is the one its page then asks for.
 */
export const graphOptions = (
  focusId: string,
  look: Pick<GraphLook, "includePartners" | "includeSiblings"> & {
    expanded?: GraphLook["expanded"];
  },
  editing: boolean,
  locale: Locale
): GraphModelOptions => ({
  down: GENERATIONS.down,
  editing,
  expanded: look.expanded,
  focusId,
  includePartners: look.includePartners,
  includeSiblings: look.includeSiblings,
  locale,
  up: GENERATIONS.up,
});

const settingsStorage = createLocalStorage(STORAGE_KEYS.graphSettings);

/** Accepts whatever is in storage and falls back field by field. */
export const parseSettings = (
  raw: string | null | undefined
): GraphSettings => {
  const stored = storedRecord(raw);
  return {
    includeCircle: stored.includeCircle === true,
    includePartners: stored.includePartners === true,
    includeSiblings: stored.includeSiblings === true,
  };
};

/** No branch opened by hand. */
const NO_KEYS: ReadonlySet<string> = new Set();

/**
 * The switches are the viewer's own setting; the address only says how a
 * tree looked when they were changed on it.
 */
export const useGraphView = create<GraphViewState>(() => ({
  ...parseSettings(settingsStorage.get()),
  anchorNodeId: null,
  detailsOf: null,
  focusedId: null,
  hoveredId: null,
  unionId: null,
  unionOf: null,
}));

type TreeRoute = Extract<Route, { view: "tree" }>;

const treeRoute = (): TreeRoute | null => {
  const route = currentRoute();
  return route.view === "tree" ? route : null;
};

/** What the tree shows: the address first, then the viewer's setting. */
interface GraphLook extends GraphSettings {
  /** Branches opened by hand, beyond what the tree shows by itself. */
  expanded: ReadonlySet<string>;
}

export const useGraphLook = (): GraphLook => {
  const route = useRoute();
  const look: TreeLook = route.view === "tree" ? route : {};
  // Only the two switches: the store also changes with every pointed node.
  const storedPartners = useGraphView((state) => state.includePartners);
  const storedSiblings = useGraphView((state) => state.includeSiblings);
  const storedCircle = useGraphView((state) => state.includeCircle);
  const { open } = look;
  const expanded = useMemo(() => (open ? new Set(open) : NO_KEYS), [open]);
  return {
    expanded,
    includeCircle: look.circle ?? storedCircle,
    includePartners: look.partners ?? storedPartners,
    includeSiblings: look.siblings ?? storedSiblings,
  };
};

const saveSettings = (patch: Partial<GraphSettings>): void => {
  useGraphView.setState({ ...patch, anchorNodeId: null });
  const { includeSiblings, includePartners, includeCircle } =
    useGraphView.getState();
  settingsStorage.set(
    JSON.stringify({ includeCircle, includePartners, includeSiblings })
  );
};

/*
 * A switch is kept as the setting and written into the address of the tree
 * it was changed on. It is no step of its own in the history: Back leads to
 * the tree before, not to the switch before.
 */
export const setIncludeSiblings = (includeSiblings: boolean): void => {
  saveSettings({ includeSiblings });
  const route = treeRoute();
  if (route) {
    navigate({ ...route, siblings: includeSiblings }, { replace: true });
  }
};

export const setIncludeCircle = (includeCircle: boolean): void => {
  saveSettings({ includeCircle });
  const route = treeRoute();
  if (route) {
    navigate({ ...route, circle: includeCircle }, { replace: true });
  }
};

export const setIncludePartners = (includePartners: boolean): void => {
  saveSettings({ includePartners });
  const route = treeRoute();
  if (route) {
    navigate({ ...route, partners: includePartners }, { replace: true });
  }
};

/** The opened branches with one more or one less. */
export const withBranch = (
  open: readonly string[],
  key: string,
  opened: boolean
): string[] => {
  const rest = open.filter((other) => other !== key);
  return opened ? [...rest, key] : rest;
};

/**
 * Opens (`open`) or closes one person's parents / children branch; the
 * person keeps their place on screen. A step in the history: Back closes
 * what was opened last.
 */
export const setBranch = (
  direction: BranchDirection,
  personId: string,
  open: boolean
): void => {
  const route = treeRoute();
  if (!route) {
    return;
  }
  useGraphView.setState({ anchorNodeId: personNodeId(personId) });
  navigate({
    ...route,
    open: withBranch(route.open ?? [], branchKey(direction, personId), open),
  });
};

/**
 * Opens or closes the children of a shown union at its own handle; the
 * union keeps its place on screen. A step in the history, like `setBranch`.
 */
export const setUnionBranch = (familyId: string, open: boolean): void => {
  const route = treeRoute();
  if (!route) {
    return;
  }
  const id = unionNodeId(familyId);
  useGraphView.setState({ anchorNodeId: id });
  navigate({
    ...route,
    open: withBranch(route.open ?? [], branchKey("down", id), open),
  });
};

/** Folds every branch opened by hand away again. */
export const resetBranches = (): void => {
  const route = treeRoute();
  if (!route) {
    return;
  }
  useGraphView.setState({ anchorNodeId: null });
  navigate({ ...route, open: undefined });
};

/**
 * The tree of `rootId` is shown now. What was of the moment on another
 * person's tree (the pressed union, the open sheet, the pointed node, the
 * node to hold in place) is forgotten, so it does not come back when
 * that tree is shown again.
 */
export const startTree = (rootId: string): void => {
  const { detailsOf, unionId, unionOf } = useGraphView.getState();
  const same = unionOf === rootId;
  useGraphView.setState({
    anchorNodeId: null,
    detailsOf: detailsOf === rootId ? detailsOf : null,
    focusedId: null,
    hoveredId: null,
    unionId: same ? unionId : null,
    unionOf: same ? unionOf : null,
  });
};

/**
 * The node the user acted on, to hold in place across the layout that
 * follows; asked for once, later layouts are not that action's.
 */
export const takeAnchor = (): string | null => {
  const { anchorNodeId } = useGraphView.getState();
  if (anchorNodeId !== null) {
    useGraphView.setState({ anchorNodeId: null });
  }
  return anchorNodeId;
};

/** Shows a union in the life card; `null` gives it back to the person. */
export const selectUnion = (unionId: string | null): void => {
  useGraphView.setState({ unionId, unionOf: treeRoute()?.id ?? null });
};

/** The picked union, as long as the tree is still the one it was picked on. */
export const useSelectedUnion = (): string | null => {
  const route = useRoute();
  const rootId = route.view === "tree" ? (route.id ?? null) : null;
  return useGraphView((state) =>
    state.unionOf === rootId ? state.unionId : null
  );
};

/** Phone: brings up the details of the focus person, `null` puts them away. */
export const setDetailsOpen = (detailsOf: string | null): void => {
  useGraphView.setState({ detailsOf });
};

type Pointing = "hoveredId" | "focusedId";

/**
 * Marks the node the pointer (`hoveredId`) or the keyboard (`focusedId`)
 * is on, or takes that back when it leaves. The two are kept apart, so
 * the pointer passing by does not take the mark from the focused node.
 */
export const setPointed = (by: Pointing, nodeId: string, on: boolean): void => {
  if (on) {
    useGraphView.setState({ [by]: nodeId });
  } else if (useGraphView.getState()[by] === nodeId) {
    // Otherwise it was left after the next one was already entered.
    useGraphView.setState({ [by]: null });
  }
};

const among = (shown: ReadonlySet<string>, id: string | null): string | null =>
  id !== null && shown.has(id) ? id : null;

/**
 * The node among `shown` that is pointed at: the pointer comes before the
 * keyboard.
 */
export const usePointed = (shown: ReadonlySet<string>): string | null =>
  useGraphView(
    (state) => among(shown, state.hoveredId) ?? among(shown, state.focusedId)
  );
