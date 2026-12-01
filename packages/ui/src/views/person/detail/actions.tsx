import { META_KEYS } from "@tilia/core";
import { useShortcut } from "@ui-sdk/react/shortcuts";
import { HouseIcon, NetworkIcon, PencilIcon, Trash2Icon } from "lucide-react";

import { ActionBar } from "../../../components/action-bar";
import type { PageAction } from "../../../components/action-bar";
import {
  askDeletePerson,
  askSetHomePerson,
} from "../../../components/person-actions";
import { useTranslation } from "../../../i18n";
import { useLabels } from "../../../lib/labels";
import { useSnapshot } from "../../../state/app";
import { navigate } from "../../../state/router";
import { showInTree } from "../../tree/root";

/** `E`, or Cmd/Ctrl+E while typing, switches to edit mode. */
const useEditShortcut = (personId: string): void => {
  const { t } = useTranslation("persons");
  const edit = () => {
    navigate({ edit: true, id: personId, view: "person" });
  };
  useShortcut("e", edit, { description: t("detail.edit") });
  useShortcut("mod+e", edit);
};

/**
 * Edit is the primary action; the tree is one click away; the
 * rare and consequential actions sit in the overflow menu.
 */
export const DetailActions = ({ personId }: { personId: string }) => {
  const { t } = useTranslation("persons");
  const snapshot = useSnapshot();
  const labels = useLabels();
  const isHome = snapshot.meta.get(META_KEYS.homePersonId) === personId;
  useEditShortcut(personId);
  const actions: PageAction[] = [
    {
      icon: NetworkIcon,
      id: "graph",
      label: t("detail.showInTree"),
      run: () => {
        showInTree(personId, "graph");
      },
      priority: "secondary",
    },
    {
      disabled: isHome,
      icon: HouseIcon,
      id: "home",
      label: t(isHome ? "header.isHome" : "header.setHome"),
      run: () => {
        void askSetHomePerson(personId);
      },
      priority: "overflow",
    },
    {
      destructive: true,
      icon: Trash2Icon,
      id: "delete",
      label: t("detail.delete"),
      run: () => {
        void askDeletePerson(personId);
      },
      priority: "overflow",
    },
    {
      icon: PencilIcon,
      id: "edit",
      label: t("detail.edit"),
      run: () => {
        navigate({ edit: true, id: personId, view: "person" });
      },
      priority: "primary",
      shortcut: "E",
    },
  ];
  return <ActionBar actions={actions} label={labels.person(personId)} />;
};
