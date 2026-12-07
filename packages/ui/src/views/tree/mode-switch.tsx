import { Button } from "@ui-sdk/react/button";
import {
  Menu,
  MenuContent,
  MenuItemIndicator,
  MenuRadioGroup,
  MenuRadioItem,
  MenuTrigger,
} from "@ui-sdk/react/menu";
import {
  SegmentedControl,
  SegmentedControlIndicator,
  SegmentedControlItem,
} from "@ui-sdk/react/segmented-control";
import { ChevronDownIcon } from "lucide-react";

import { useTranslation } from "../../i18n";
import { useIsMobile } from "../../lib/use-media-query";
import { isTreeMode, navigate, TREE_MODES, useRoute } from "../../state/router";
import { useTreeEditing, useTreeMode } from "./root";

/**
 * The family graph and its ancestor-chart variants are one page: the graph
 * comes first and is the default, the charts are one press away. A phone's
 * header has no room for all labels beside the person and Save, so there
 * the variant in effect names a menu of all of them.
 */
export const TreeModeSwitch = () => {
  const { t } = useTranslation("shell");
  const route = useRoute();
  const mode = useTreeMode();
  const mobile = useIsMobile();
  // The circle cannot be edited, so the edit mode leaves it out.
  const editing = useTreeEditing();
  const modes = editing
    ? TREE_MODES.filter((option) => option !== "circle")
    : TREE_MODES;
  const choose = (next: unknown) => {
    if (isTreeMode(next) && route.view === "tree") {
      navigate({ ...route, mode: next });
    }
  };
  if (mobile) {
    return (
      <Menu>
        <MenuTrigger render={<Button />}>
          <span className="sr-only">{t("tree.mode")}: </span>
          {t(`tree.modes.${mode}`)}
          <ChevronDownIcon
            aria-hidden="true"
            className="text-muted-foreground"
          />
        </MenuTrigger>
        <MenuContent>
          <MenuRadioGroup onValueChange={choose} value={mode}>
            {modes.map((option) => (
              <MenuRadioItem closeOnSelect key={option} value={option}>
                <MenuItemIndicator />
                {t(`tree.modes.${option}`)}
              </MenuRadioItem>
            ))}
          </MenuRadioGroup>
        </MenuContent>
      </Menu>
    );
  }
  return (
    <SegmentedControl
      aria-label={t("tree.mode")}
      onValueChange={choose}
      value={mode}
    >
      <SegmentedControlIndicator />
      {modes.map((option) => (
        <SegmentedControlItem key={option} value={option}>
          {t(`tree.modes.${option}`)}
        </SegmentedControlItem>
      ))}
    </SegmentedControl>
  );
};
