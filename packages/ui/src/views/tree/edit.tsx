import { Button } from "@ui-sdk/react/button";
import { useShortcut } from "@ui-sdk/react/shortcuts";
import { CheckIcon, LinkIcon, PencilIcon, UserPlusIcon } from "lucide-react";
import type { MouseEvent } from "react";
import { create } from "zustand";

import { openContextMenu } from "../../components/context-menu";
import type { MenuAction } from "../../components/context-menu";
import { FamilyLinkDialog } from "../../components/editors/family-link-dialog";
import type { LinkRequest } from "../../components/editors/family-plan";
import { i18n, useTranslation } from "../../i18n";
import { useIsMobile } from "../../lib/use-media-query";
import { currentRoute, leaveTo, navigate, useRoute } from "../../state/router";
import { openNewPerson } from "../../state/ui";
import type { NewPersonLink } from "../../state/ui";

/**
 * "Baum bearbeiten": the tree page with its empty places. Like the edit
 * page of a record it has an address of its own, is entered with "Edit"
 * (`E`) and left with "Done" (Escape); outside it nothing on the tree
 * page changes data.
 */
export const useTreeEditing = (): boolean => {
  const route = useRoute();
  return route.view === "tree" && route.edit === true;
};

const setTreeEditing = (editing: boolean): void => {
  const route = currentRoute();
  if (route.view !== "tree") {
    return;
  }
  if (editing) {
    navigate({ ...route, edit: true });
  } else {
    // Back to the tree it was entered from, where that is the page before.
    leaveTo({ ...route, edit: undefined });
  }
};

const enter = (): void => {
  setTreeEditing(true);
};

const leave = (): void => {
  setTreeEditing(false);
};

/** The two ways to fill an empty place: somebody new, or somebody known. */
export interface RelativeSlot {
  created: NewPersonLink;
  existing: LinkRequest;
}

const useLinking = create<{ request: LinkRequest | null }>(() => ({
  request: null,
}));

/** What an empty place offers, as on the edit pages of person and family. */
export const slotActions = (slot: RelativeSlot): MenuAction[] => [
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

/** A press on an empty place: the menu opens where it was pressed. */
export const openSlotMenu = (slot: RelativeSlot, event: MouseEvent): void => {
  openContextMenu(slotActions(slot), event);
};

/** Picks the existing person for an empty place; one for every variant. */
export const TreeLinkDialog = () => {
  const request = useLinking((state) => state.request);
  return (
    <FamilyLinkDialog
      onClose={() => {
        useLinking.setState({ request: null });
      }}
      request={request}
    />
  );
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
