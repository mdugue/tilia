import { META_KEYS } from "@tilia/core";
import { HouseIcon, NetworkIcon } from "lucide-react";

import { ActionBar } from "../../../components/action-bar";
import {
  askDeletePerson,
  askSetHomePerson,
} from "../../../components/person-actions";
import { useRecordActions } from "../../../components/record-page";
import { useLocale, useTranslation } from "../../../i18n";
import { useLabels } from "../../../lib/labels";
import { useSnapshot } from "../../../state/app";
import { personOrder } from "../../persons/rows";
import { showInTree } from "../../tree/root";

/**
 * The shared record actions (pager, delete in the menu, Edit) plus what
 * only a person has: the tree, one click away, and the home person.
 */
export const DetailActions = ({ personId }: { personId: string }) => {
  const { t } = useTranslation("persons");
  const snapshot = useSnapshot();
  const locale = useLocale();
  const labels = useLabels();
  const isHome = snapshot.meta.get(META_KEYS.homePersonId) === personId;
  const actions = useRecordActions({
    defaultOrder: () => personOrder(snapshot, t("common:unnamed"), locale),
    extra: [
      {
        icon: NetworkIcon,
        id: "graph",
        label: t("detail.showInTree"),
        priority: "secondary",
        run: () => {
          showInTree(personId, "graph");
        },
      },
      {
        disabled: isHome,
        icon: HouseIcon,
        id: "home",
        label: t(isHome ? "header.isHome" : "header.setHome"),
        priority: "overflow",
        run: () => {
          void askSetHomePerson(personId);
        },
      },
    ],
    id: personId,
    onDelete: async () => {
      await askDeletePerson(personId);
    },
    section: "persons",
  });
  return <ActionBar actions={actions} label={labels.person(personId)} />;
};
