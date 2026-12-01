import { META_KEYS } from "@tilia/core";
import { UserRoundPlusIcon } from "lucide-react";
import { useEffect } from "react";

import type { MenuAction } from "../../components/context-menu";
import { i18n } from "../../i18n";
import { setTreeRoot, useApp, useSnapshot } from "../../state/app";
import {
  currentRoute,
  formatRoute,
  navigate,
  useRoute,
} from "../../state/router";
import type { TreeMode } from "../../state/router";
import { openNewPerson } from "../../state/ui";

/**
 * "Baum bearbeiten": the tree page with its empty places. Like the edit
 * page of a record it has an address of its own; outside it nothing on
 * the tree page changes data (`edit.tsx`).
 */
export const useTreeEditing = (): boolean => {
  const route = useRoute();
  return route.view === "tree" && route.edit === true;
};

export const useTreeMode = (): TreeMode => {
  const route = useRoute();
  return route.view === "tree" ? (route.mode ?? "graph") : "graph";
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

/** Builds the tree around a person, in the given or the current variant. */
export const showInTree = (personId: string, mode?: TreeMode): void => {
  const route = currentRoute();
  const current = route.view === "tree" ? route : undefined;
  navigate({
    edit: current?.edit,
    id: personId,
    mode: mode ?? current?.mode,
    view: "tree",
  });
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
