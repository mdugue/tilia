import { Button } from "@ui-sdk/react/button";
import { useShortcut } from "@ui-sdk/react/shortcuts";
import { CheckIcon, LinkIcon, PencilIcon, UserPlusIcon } from "lucide-react";
import { useEffect } from "react";
import type { MouseEvent } from "react";
import { create } from "zustand";

import { openContextMenu } from "../../components/context-menu";
import type { MenuAction } from "../../components/context-menu";
import { hashLinkOf } from "../../components/edit-guards";
import { FamilyLinkDialog } from "../../components/editors/family-link-dialog";
import type {
  LinkRequest,
  RelativeSlot,
} from "../../components/editors/family-plan";
import { i18n, useTranslation } from "../../i18n";
import { useIsMobile } from "../../lib/use-media-query";
import {
  currentRoute,
  leaveTo,
  navigate,
  parseRoute,
  staysInTreeEdit,
} from "../../state/router";
import { openNewPerson } from "../../state/ui";
import { useTreeEditing } from "./root";

const enter = (): void => {
  const route = currentRoute();
  if (route.view === "tree") {
    navigate({ ...route, edit: true });
  }
};

const leave = (): void => {
  const route = currentRoute();
  if (route.view === "tree") {
    // Back to the tree it was entered from, where that is the page before.
    leaveTo({ ...route, edit: undefined });
  }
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
 * A press on an empty place: the menu opens where it was pressed and
 * offers what the edit pages of person and family offer, somebody new or
 * somebody who is in the project already.
 */
export const openSlotMenu = (slot: RelativeSlot, event: MouseEvent): void => {
  const actions: MenuAction[] = [
    {
      icon: UserPlusIcon,
      id: "new",
      label: i18n.t("families:link.newPerson"),
      run: () => {
        openNewPerson(slot.created);
      },
    },
    {
      icon: LinkIcon,
      id: "existing",
      label: i18n.t("families:link.existingPerson"),
      run: () => {
        useLinking.setState({ request: slot.existing });
      },
    },
  ];
  openContextMenu(actions, event);
};

const closeLink = (): void => {
  useLinking.setState({ request: null });
};

/**
 * Picks the existing person for an empty place; one for every variant.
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
 * "Edit" on the tree page and "Done" in its edit mode, where a record's
 * page has them: last in the header, as the one filled button.
 */
export const TreeEditButton = () => {
  const { t } = useTranslation("registers");
  const mobile = useIsMobile();
  const editing = useTreeEditing();
  useShortcut(editing ? null : "e", enter, { description: t("record.edit") });
  useShortcut(editing ? null : "mod+e", enter);
  useShortcut(editing ? "escape" : null, leave, {
    description: t("record.done"),
  });
  useEffect(() => {
    if (editing) {
      globalThis.addEventListener("click", followInPlace);
    }
    return () => {
      globalThis.removeEventListener("click", followInPlace);
    };
  }, [editing]);
  const label = editing ? t("record.done") : t("record.edit");
  const Icon = editing ? CheckIcon : PencilIcon;
  return (
    <Button
      aria-keyshortcuts={editing ? "Escape" : "E"}
      aria-label={mobile ? label : undefined}
      data-variant="solid"
      onClick={editing ? leave : enter}
    >
      <Icon aria-hidden="true" />
      {mobile ? null : label}
    </Button>
  );
};
