import { Button } from "@ui-sdk/react/button";
import { useShortcut } from "@ui-sdk/react/shortcuts";
import { PencilIcon } from "lucide-react";
import { useEffect } from "react";
import { create } from "zustand";

import type { PageAction } from "../../components/action-bar";
import { hashLinkOf } from "../../components/edit-guards";
import { useEditSession } from "../../components/edit-session";
import { FamilyLinkDialog } from "../../components/editors/family-link-dialog";
import type {
  LinkRequest,
  RelativeSlot,
} from "../../components/editors/family-plan";
import { useTranslation } from "../../i18n";
import { useIsMobile } from "../../lib/use-media-query";
import { useDraftDiff } from "../../state/app";
import {
  currentRoute,
  navigate,
  parseRoute,
  staysInTreeEdit,
} from "../../state/router";
import type { Route } from "../../state/router";
import { useTreeEditing } from "./root";

const enter = (): void => {
  const route = currentRoute();
  if (route.view === "tree") {
    navigate({ ...route, edit: true });
  }
};

/** Whether a place is the tree's edit mode, whoever it shows and how. */
const isTreeEdit = (route: Route): boolean =>
  route.view === "tree" && route.edit === true;

/** The tree that is on screen, read: where Save and Cancel lead. */
const readTree = (): Route => {
  const route = currentRoute();
  return route.view === "tree" ? { ...route, edit: undefined } : route;
};

/**
 * A person pressed in the edit mode leads to their tree in the same mode.
 * That is no new step in the history (`staysInTreeEdit`), so the link is
 * followed through the router and not by the browser. Listens after the
 * canvas, which drops the press a drag ends in.
 */
const followInPlace = (event: globalThis.MouseEvent): void => {
  const href = event.defaultPrevented ? null : hashLinkOf(event);
  const route = href === null ? null : parseRoute(href);
  if (route && staysInTreeEdit(currentRoute(), route)) {
    event.preventDefault();
    navigate(route);
  }
};

const useLinking = create<{ request: LinkRequest | null }>(() => ({
  request: null,
}));

/**
 * A press on an empty place opens the person search for it, as the pages
 * of person and family do: somebody from the project, or somebody new
 * under the name that was typed.
 */
export const openSlot = (slot: RelativeSlot): void => {
  useLinking.setState({ request: slot.request });
};

const closeLink = (): void => {
  useLinking.setState({ request: null });
};

/**
 * Finds or creates the person for an empty place; one for every variant.
 * It belongs to the edit mode and goes with it, also when that is left
 * with Back while the dialog is up.
 */
export const TreeLinkDialog = () => {
  const request = useLinking((state) => state.request);
  const editing = useTreeEditing();
  useEffect(() => {
    if (!editing) {
      closeLink();
    }
  }, [editing]);
  useEffect(() => closeLink, []);
  return <FamilyLinkDialog onClose={closeLink} request={request} />;
};

/**
 * The tree's edit mode as an edit session like a record's page has (D-52):
 * a relative that is added is a draft until Save, Cancel drops it. Another
 * person or another kind of tree is still the same session. Returns Cancel
 * and Save for the header, and how many changes wait.
 */
export const useTreeEditSession = (): {
  actions: PageAction[];
  changes: number;
} => {
  const editing = useTreeEditing();
  const changes = useDraftDiff().size;
  const actions = useEditSession({
    active: editing,
    back: readTree,
    changes: editing ? changes : 0,
    stays: isTreeEdit,
  });
  useEffect(() => {
    if (editing) {
      globalThis.addEventListener("click", followInPlace);
    }
    return () => {
      globalThis.removeEventListener("click", followInPlace);
    };
  }, [editing]);
  return { actions, changes };
};

/**
 * "Edit" on the tree page, where a record's page has it: last in the
 * header, as the one filled button.
 */
export const TreeEditButton = () => {
  const { t } = useTranslation("registers");
  const mobile = useIsMobile();
  const label = t("record.edit");
  useShortcut("e", enter, { description: label });
  useShortcut("mod+e", enter);
  return (
    <Button
      aria-keyshortcuts="E"
      aria-label={mobile ? label : undefined}
      data-variant="solid"
      onClick={enter}
    >
      <PencilIcon aria-hidden="true" />
      {mobile ? null : label}
    </Button>
  );
};
