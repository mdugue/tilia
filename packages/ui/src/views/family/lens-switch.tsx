import {
  SegmentedControl,
  SegmentedControlIndicator,
  SegmentedControlItem,
} from "@ui-sdk/react/segmented-control";
import {
  ChartGanttIcon,
  ListIcon,
  ListTreeIcon,
  MapIcon,
  NetworkIcon,
  OrbitIcon,
  RainbowIcon,
} from "lucide-react";
import type { LucideIcon } from "lucide-react";

import { useTranslation } from "../../i18n";
import type { CommandId } from "../../keys/catalog";
import { useCommand } from "../../keys/commands";
import { KeyTip } from "../../keys/key-tip";
import {
  isLens,
  LENSES,
  navigate,
  throughLens,
  useRoute,
} from "../../state/router";
import type { Lens } from "../../state/router";
import { useLens, useTreeRootId } from "../tree/root";

export const LENS_COMMAND: Record<Lens, CommandId> = {
  circle: "tree.circle",
  fan: "tree.fan",
  graph: "tree.graph",
  list: "tree.list",
  map: "tree.map",
  pedigree: "tree.pedigree",
  time: "tree.time",
};

/** What each picture looks like, small. */
const LENS_ICON: Record<Lens, LucideIcon> = {
  circle: OrbitIcon,
  fan: RainbowIcon,
  graph: NetworkIcon,
  list: ListIcon,
  map: MapIcon,
  pedigree: ListTreeIcon,
  time: ChartGanttIcon,
};

/** 1 to 7 choose the lens, in the order the switch shows them. */
const LensKey = ({
  mode,
  choose,
}: {
  mode: Lens;
  choose: (next: Lens) => void;
}) => {
  useCommand(LENS_COMMAND[mode], () => {
    choose(mode);
  });
  return null;
};

/** A lens whose key (1 to 7) its tooltip names. */
const LensItem = ({ mode }: { mode: Lens }) => {
  const { t } = useTranslation("shell");
  const label = t(`tree.modes.${mode}`);
  const Icon = LENS_ICON[mode];
  return (
    <KeyTip command={LENS_COMMAND[mode]} label={label} side="bottom">
      <SegmentedControlItem value={mode}>
        <Icon aria-hidden="true" />
        <span data-lens-name="">{label}</span>
      </SegmentedControlItem>
    </KeyTip>
  );
};

/**
 * The ways to look at the family, one press apart, on a phone as well: there
 * only the one in effect has its name beside its sign. The list, the map
 * and the time have nothing to edit: going there from the tree's edit mode
 * stores what was added, as every way on does (D-130).
 */
export const LensSwitch = () => {
  const { t } = useTranslation("shell");
  const route = useRoute();
  const mode = useLens();
  const rootId = useTreeRootId();

  const choose = (next: unknown) => {
    if (isLens(next) && next !== mode && route.view === "family") {
      navigate(throughLens(route, next, rootId));
    }
  };
  return (
    <>
      {LENSES.map((option) => (
        <LensKey choose={choose} key={option} mode={option} />
      ))}
      <SegmentedControl
        aria-label={t("tree.mode")}
        className="urahn-lenses"
        onValueChange={choose}
        value={mode}
      >
        <SegmentedControlIndicator />
        {LENSES.map((option) => (
          <LensItem key={option} mode={option} />
        ))}
      </SegmentedControl>
    </>
  );
};
