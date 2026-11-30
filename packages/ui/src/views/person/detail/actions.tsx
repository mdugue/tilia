import { META_KEYS } from "@tilia/core";
import { confirm } from "@ui-sdk/react/alert-dialog";
import { useShortcut } from "@ui-sdk/react/shortcuts";
import {
  FanIcon,
  HouseIcon,
  NetworkIcon,
  PencilIcon,
  Trash2Icon,
} from "lucide-react";

import { ActionBar } from "../../../components/action-bar";
import type { PageAction } from "../../../components/action-bar";
import { useTranslation } from "../../../i18n";
import { useLabels } from "../../../lib/labels";
import { run } from "../../../lib/run";
import { setHomePerson, useSnapshot } from "../../../state/app";
import { navigate } from "../../../state/router";
import { showInTree } from "../../tree/root";
import { useDeletePerson } from "../edit/danger-section";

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
 * Changing the home person changes where the whole project starts, so it
 * asks first and says what will change and from whom to whom.
 */
const useSetHomePerson = (personId: string) => {
  const { t } = useTranslation("persons");
  const snapshot = useSnapshot();
  const labels = useLabels();
  return async () => {
    const currentId = snapshot.meta.get(META_KEYS.homePersonId);
    const agreed = await confirm({
      confirmLabel: t("detail.home.confirm"),
      description: t(
        currentId && snapshot.persons.has(currentId)
          ? "detail.home.description"
          : "detail.home.descriptionFirst",
        {
          current: labels.person(currentId),
          name: labels.person(personId),
        }
      ),
      title: t("detail.home.title", { name: labels.person(personId) }),
    });
    if (agreed) {
      await run(
        async () => {
          await setHomePerson(personId);
        },
        { success: t("header.homeSet") }
      );
    }
  };
};

/**
 * Edit is the primary action; the two tree views are one click away; the
 * rare and consequential actions sit in the overflow menu.
 */
export const DetailActions = ({ personId }: { personId: string }) => {
  const { t } = useTranslation("persons");
  const snapshot = useSnapshot();
  const labels = useLabels();
  const remove = useDeletePerson(personId);
  const setHome = useSetHomePerson(personId);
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
      icon: FanIcon,
      id: "fan",
      label: t("detail.showInFan"),
      run: () => {
        showInTree(personId, "fan");
      },
      priority: "secondary",
    },
    {
      disabled: isHome,
      icon: HouseIcon,
      id: "home",
      label: t(isHome ? "header.isHome" : "header.setHome"),
      run: () => {
        void setHome();
      },
      priority: "overflow",
    },
    {
      destructive: true,
      icon: Trash2Icon,
      id: "delete",
      label: t("detail.delete"),
      run: () => {
        void remove();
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
