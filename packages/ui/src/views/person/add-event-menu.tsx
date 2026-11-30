import { addFamily } from "@tilia/core";
import type { EventType } from "@tilia/core";
import {
  Menu,
  MenuContent,
  MenuItem,
  MenuSeparator,
  MenuTrigger,
} from "@ui-sdk/react/menu";
import { PlusIcon } from "lucide-react";
import { useMemo } from "react";

import type { EventDefaults } from "../../components/editors/event-draft";
import { useTranslation } from "../../i18n";
import { useLabels } from "../../lib/labels";
import { run } from "../../lib/run";
import { mutate, useSnapshot } from "../../state/app";
import { unionsOf } from "./relatives";

const EARLY_TYPES: readonly EventType[] = ["birth", "baptism"];
const LATE_TYPES: readonly EventType[] = [
  "death",
  "burial",
  "occupation",
  "residence",
];

interface AddEventMenuProps {
  personId: string;
  onPick: (defaults: EventDefaults) => void;
}

/** Quick menu of the common event types for one person. */
export const AddEventMenu = ({ personId, onPick }: AddEventMenuProps) => {
  const { t } = useTranslation("persons");
  const snapshot = useSnapshot();
  const labels = useLabels();
  const unions = useMemo(
    () => unionsOf(snapshot, personId),
    [snapshot, personId]
  );

  const marryInNewUnion = async () => {
    const familyId = await run(
      async () =>
        await mutate((tx) =>
          addFamily(tx, { partner1Id: personId, type: "marriage" })
        )
    );
    if (familyId) {
      onPick({ familyId, type: "marriage" });
    }
  };

  const typeItem = (type: EventType) => (
    <MenuItem
      key={type}
      onSelect={() => {
        onPick({ principalId: personId, type });
      }}
      value={type}
    >
      {t(`domain:eventType.${type}`)}
    </MenuItem>
  );

  return (
    <Menu>
      <MenuTrigger data-variant="ghost">
        <PlusIcon aria-hidden="true" />
        {t("timeline.add")}
      </MenuTrigger>
      <MenuContent>
        {EARLY_TYPES.map(typeItem)}
        {unions.map((union) => (
          <MenuItem
            key={union.familyId}
            onSelect={() => {
              onPick({ familyId: union.familyId, type: "marriage" });
            }}
            value={`marriage:${union.familyId}`}
          >
            {union.partnerId
              ? t("timeline.marriageWith", {
                  name: labels.person(union.partnerId, "short"),
                })
              : t("timeline.marriageUnknown")}
          </MenuItem>
        ))}
        <MenuItem
          onSelect={() => {
            void marryInNewUnion();
          }}
          value="marriage:new"
        >
          {t(
            unions.length === 0
              ? "domain:eventType.marriage"
              : "timeline.marriageNew"
          )}
        </MenuItem>
        {LATE_TYPES.map(typeItem)}
        <MenuSeparator />
        <MenuItem
          onSelect={() => {
            onPick({ principalId: personId, type: "custom" });
          }}
          value="custom"
        >
          {t("timeline.addOther")}
        </MenuItem>
      </MenuContent>
    </Menu>
  );
};
