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
import type { CommandId } from "../../keys/catalog";
import { useCommand } from "../../keys/commands";
import { KeyTip } from "../../keys/key-tip";
import { Keys } from "../../keys/keys";
import { useIsMobile } from "../../lib/use-media-query";
import { isTreeMode, navigate, TREE_MODES, useRoute } from "../../state/router";
import type { TreeMode } from "../../state/router";
import { useTreeEditing, useTreeMode } from "./root";

const MODE_COMMAND: Record<TreeMode, CommandId> = {
  fan: "tree.fan",
  graph: "tree.graph",
  pedigree: "tree.pedigree",
  circle: "tree.circle",
  map: "tree.map",
};

/** 1 to 5 choose the variant, in the order the switch shows them. */
const ModeKey = ({
  mode,
  choose,
}: {
  mode: TreeMode;
  choose: (next: TreeMode) => void;
}) => {
  useCommand(MODE_COMMAND[mode], () => {
    choose(mode);
  });
  return null;
};

/** A variant whose key (1 to 5) its tooltip names. */
const ModeItem = ({ mode }: { mode: TreeMode }) => {
  const { t } = useTranslation("shell");
  const label = t(`tree.modes.${mode}`);
  return (
    <KeyTip command={MODE_COMMAND[mode]} label={label} side="bottom">
      <SegmentedControlItem value={mode}>{label}</SegmentedControlItem>
    </KeyTip>
  );
};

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

  const choose = (next: unknown) => {
    if (isTreeMode(next) && route.view === "tree") {
      navigate({ ...route, mode: next });
    }
  };
  // The map has nothing to edit: while the tree is edited it is not offered.
  const editing = useTreeEditing();
  const modes = editing
    ? TREE_MODES.filter((option) => option !== "map")
    : TREE_MODES;
  const keys = modes.map((option) => (
    <ModeKey choose={choose} key={option} mode={option} />
  ));
  if (mobile) {
    return (
      <>
        {keys}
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
                  <span className="flex-1">{t(`tree.modes.${option}`)}</span>
                  <Keys
                    className="text-muted-foreground ms-4"
                    command={MODE_COMMAND[option]}
                  />
                </MenuRadioItem>
              ))}
            </MenuRadioGroup>
          </MenuContent>
        </Menu>
      </>
    );
  }
  return (
    <>
      {keys}
      <SegmentedControl
        aria-label={t("tree.mode")}
        onValueChange={choose}
        value={mode}
      >
        <SegmentedControlIndicator />
        {modes.map((option) => (
          <ModeItem key={option} mode={option} />
        ))}
      </SegmentedControl>
    </>
  );
};
