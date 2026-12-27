import {
  SegmentedControl,
  SegmentedControlIndicator,
  SegmentedControlItem,
} from "@ui-sdk/react/segmented-control";
import type { ReactNode } from "react";

import { useTranslation } from "../../i18n";
import { navigate, useRoute } from "../../state/router";

/** What a row of the list is: a person, or a family with its partners. */
const GroupSwitch = () => {
  const { t } = useTranslation("shell");
  const route = useRoute();
  const families = route.view === "family" && route.group === "families";
  return (
    <SegmentedControl
      aria-label={t("lens.group")}
      onValueChange={(next: unknown) => {
        if (route.view === "family") {
          navigate({
            ...route,
            group: next === "families" ? "families" : undefined,
          });
        }
      }}
      value={families ? "families" : "persons"}
    >
      <SegmentedControlIndicator />
      <SegmentedControlItem value="persons">
        {t("nav.persons")}
      </SegmentedControlItem>
      <SegmentedControlItem value="families">
        {t("nav.families")}
      </SegmentedControlItem>
    </SegmentedControl>
  );
};

/** The line of the toolbar only a list has: its rows, and views of them. */
export const ListGroup = ({ children }: { children: ReactNode }) => (
  <div
    className="flex min-w-0 basis-full items-center gap-2"
    data-lens="list families"
  >
    <GroupSwitch />
    {children}
  </div>
);
