import {
  SegmentedControl,
  SegmentedControlIndicator,
  SegmentedControlItem,
} from "@ui-sdk/react/segmented-control";

import { useTranslation } from "../../i18n";
import { isTreeMode, navigate, TREE_MODES, useRoute } from "../../state/router";
import { useTreeMode } from "./root";

/**
 * The family graph and its ancestor-chart variants are one page: the graph
 * comes first and is the default, the charts are one press away.
 */
export const TreeModeSwitch = () => {
  const { t } = useTranslation("shell");
  const route = useRoute();
  const mode = useTreeMode();
  return (
    <SegmentedControl
      aria-label={t("tree.mode")}
      onValueChange={(next: string | null) => {
        if (isTreeMode(next) && route.view === "tree") {
          navigate({ id: route.id, mode: next, view: "tree" });
        }
      }}
      value={mode}
    >
      <SegmentedControlIndicator />
      {TREE_MODES.map((option) => (
        <SegmentedControlItem key={option} value={option}>
          {t(`tree.modes.${option}`)}
        </SegmentedControlItem>
      ))}
    </SegmentedControl>
  );
};
