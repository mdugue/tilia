import { META_KEYS } from "@urahn/core";
import { UserRoundPlusIcon } from "lucide-react";
import { useEffect } from "react";

import type { MenuAction } from "../../components/context-menu";
import {
  markMorphOn,
  TREE_PANEL_SLOT,
  TREE_ROOT_SLOT,
} from "../../components/morph";
import { i18n } from "../../i18n";
import { delay } from "../../lib/delay";
import { setTreeRoot, useApp, useSnapshot } from "../../state/app";
import {
  currentRoute,
  editableTreeMode,
  formatRoute,
  isEditRoute,
  isTreeEdit,
  navigate,
  useRoute,
} from "../../state/router";
import type { Route, TreeMode } from "../../state/router";
import { openNewPerson } from "../../state/ui";

/**
 * "Baum bearbeiten": the tree page with its empty places. Like the edit
 * page of a record it has an address of its own; outside it nothing on
 * the tree page changes data (`edit.tsx`).
 */
export const useTreeEditing = (): boolean => isTreeEdit(useRoute());

/** The tree shown; while the tree is edited, one that can be edited. */
export const useTreeMode = (): TreeMode => {
  const route = useRoute();
  if (route.view !== "tree") {
    return "graph";
  }
  const mode = route.mode ?? "graph";
  return isTreeEdit(route) ? editableTreeMode(mode) : mode;
};

/**
 * The person the tree page is built around: the one the link names, else
 * the one last shown, else the home person. A linked person becomes the
 * remembered one, so the page reopens where it was left.
 */
export const useTreeRootId = (): string | null => {
  const snapshot = useSnapshot();
  const route = useRoute();
  const stored = useApp((state) => state.treeRootId);
  const linked = route.view === "tree" ? route.id : undefined;
  const linkedId = linked && snapshot.persons.has(linked) ? linked : null;
  useEffect(() => {
    if (linkedId && linkedId !== stored) {
      setTreeRoot(linkedId);
    }
  }, [linkedId, stored]);
  const [first] = snapshot.persons.keys();
  const rootId =
    [linkedId, stored, snapshot.meta.get(META_KEYS.homePersonId), first].find(
      (id) => id !== undefined && id !== null && snapshot.persons.has(id)
    ) ?? null;
  // An address without a person gets the one that is shown: Back from the
  // next person's tree then leads to this one, not to whoever was last.
  const unnamed = route.view === "tree" && linkedId === null ? route : null;
  useEffect(() => {
    if (unnamed && rootId) {
      navigate({ ...unnamed, id: rootId }, { replace: true });
    }
  }, [unnamed, rootId]);
  return rootId;
};

/**
 * Where a person leads on the tree page: to their own tree, in the same
 * variant and, while the tree is being edited, still with its empty places.
 */
export const useTreeHref = (): ((personId: string) => string) => {
  const mode = useTreeMode();
  const edit = useTreeEditing() || undefined;
  return (personId) => formatRoute({ edit, id: personId, mode, view: "tree" });
};

/**
 * Where the person a tree is built around stands as the place their
 * profile opens from: their box in the graph, and beside a chart, whose
 * drawing has no boxes of its own, their head in the panel.
 */
export const treePlace = (mode: TreeMode | undefined): string =>
  (mode ?? "graph") === "graph" ? TREE_ROOT_SLOT : TREE_PANEL_SLOT;

/** How long a profile waits for the tree it closes into before it goes. */
const PREPARE_MS = 200;

/** The person's graph, laid out ahead of its page; never fails. */
export const prepareTree = async (personId: string): Promise<void> => {
  const { snapshot } = useApp.getState();
  if (!snapshot) {
    return;
  }
  try {
    const { prepareGraph } = await import("../graph/prepare");
    await prepareGraph(snapshot, personId);
  } catch {
    // The tree page works its layout out itself and says what failed.
  }
};

/** How long a profile is looked at before its tree is laid out for it. */
const AHEAD_MS = 400;

/**
 * Lays a person's tree out while their profile is read, so "Im Stammbaum
 * zeigen" finds it ready and the profile can close into its box.
 */
export const useTreeAhead = (personId: string): void => {
  useEffect(() => {
    const timer = setTimeout(() => {
      void prepareTree(personId);
    }, AHEAD_MS);
    return () => {
      clearTimeout(timer);
    };
  }, [personId]);
};

/** Goes to the tree as the place the person's profile closes into. */
const closeIntoTree = (tree: Route, personId: string, place: string): void => {
  // Now, not when the tree arrives: a store that changes under a page on
  // its way in cuts the way short.
  setTreeRoot(personId);
  markMorphOn("persons", personId, place, tree);
  navigate(tree);
};

const openTree = async (
  tree: Route,
  personId: string,
  place: string
): Promise<void> => {
  const from = currentRoute();
  await Promise.race([prepareTree(personId), delay(PREPARE_MS)]);
  // Unless somebody went elsewhere in the meantime.
  if (currentRoute() === from) {
    closeIntoTree(tree, personId, place);
  }
};

/** Builds the tree around a person, in the given or the current variant. */
export const showInTree = (personId: string, mode?: TreeMode): void => {
  const route = currentRoute();
  const current = route.view === "tree" ? route : undefined;
  const shown = mode ?? current?.mode;
  const tree: Route = {
    edit: current?.edit,
    id: personId,
    mode: shown,
    view: "tree",
  };
  const place = treePlace(shown);
  const fromProfile =
    route.view === "person" && route.id === personId && !isEditRoute(route);
  if (!fromProfile) {
    // The tree page remembers its person once it is there (`useTreeRootId`).
    navigate(tree);
  } else if (place === TREE_ROOT_SLOT) {
    // The box only exists once the tree is laid out: that comes first.
    void openTree(tree, personId, place);
  } else {
    closeIntoTree(tree, personId, place);
  }
};

/** What the empty tree surface offers besides zooming. */
export const treeSurfaceActions = (): MenuAction[] => [
  {
    icon: UserRoundPlusIcon,
    id: "add-person",
    label: i18n.t("shell:overview.addPerson"),
    run: () => {
      openNewPerson();
    },
  },
];
