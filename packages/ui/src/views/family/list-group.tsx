import {
  SegmentedControl,
  SegmentedControlIndicator,
  SegmentedControlItem,
} from "@ui-sdk/react/segmented-control";

import { useTranslation } from "../../i18n";
import { navigate, useRoute } from "../../state/router";

/** What a row of the list is: a person, or a family with its partners. */
export const ListGroup = () => {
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
