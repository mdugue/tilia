import {
  SegmentedControl,
  SegmentedControlIndicator,
  SegmentedControlItem,
} from "@ui-sdk/react/segmented-control";
import { ChartGanttIcon, ListIcon, MapIcon, NetworkIcon } from "lucide-react";
import type { LucideIcon } from "lucide-react";

import { useTranslation } from "../../i18n";
import type { CommandId } from "../../keys/catalog";
import { useCommand } from "../../keys/commands";
import { KeyTip } from "../../keys/key-tip";
import { MAIN_LENSES, mainLensOf } from "../../state/router";
import { useLens, useTreeRootId } from "../tree/root";
import { showMainLens } from "./reach";
import { TreeFormKeys } from "./tree-form";

type MainLens = (typeof MAIN_LENSES)[number];

const LENS_COMMAND: Record<MainLens, CommandId> = {
  graph: "tree.graph",
  list: "tree.list",
  map: "tree.map",
  time: "tree.time",
};

/** What each picture looks like, small. */
const LENS_ICON: Record<MainLens, LucideIcon> = {
  graph: NetworkIcon,
  list: ListIcon,
  map: MapIcon,
  time: ChartGanttIcon,
};

/** 1 to 4 choose the lens, in the order the switch shows them. */
const LensKey = ({
  mode,
  choose,
}: {
  mode: MainLens;
  choose: (next: MainLens) => void;
}) => {
  useCommand(LENS_COMMAND[mode], () => {
    choose(mode);
  });
  return null;
};

/** A lens whose key (1 to 4) its tooltip names. */
const LensItem = ({ mode }: { mode: MainLens }) => {
  const { t } = useTranslation("shell");
  const label = t(`tree.modes.${mode}`);
  const Icon = LENS_ICON[mode];
  return (
    <KeyTip command={LENS_COMMAND[mode]} label={label} side="bottom">
      <SegmentedControlItem value={mode}>
        <Icon aria-hidden="true" />
        {label}
      </SegmentedControlItem>
    </KeyTip>
  );
};

/**
 * The four ways to look at the family, one press apart and each with its
 * name, on a phone as well. How the tree is drawn is chosen below them
 * (`TreeFormMenu`). The list, the map and the time have nothing to edit:
 * going there from the tree's edit mode stores what was added, as every way
 * on does (D-130).
 */
export const LensSwitch = () => {
  const { t } = useTranslation("shell");
  const mode = mainLensOf(useLens());
  const rootId = useTreeRootId();

  const choose = (next: unknown) => {
    const lens = MAIN_LENSES.find((main) => main === next);
    if (lens) {
      showMainLens(lens, rootId);
    }
  };
  return (
    <>
      {MAIN_LENSES.map((option) => (
        <LensKey choose={choose} key={option} mode={option} />
      ))}
      <TreeFormKeys />
      <SegmentedControl
        aria-label={t("tree.mode")}
        className="urahn-lenses"
        onValueChange={choose}
        value={mode}
      >
        <SegmentedControlIndicator />
        {MAIN_LENSES.map((option) => (
          <LensItem key={option} mode={option} />
        ))}
      </SegmentedControl>
    </>
  );
};
