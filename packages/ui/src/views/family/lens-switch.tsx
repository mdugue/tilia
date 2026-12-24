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
  return (
    <KeyTip command={LENS_COMMAND[mode]} label={label} side="bottom">
      <SegmentedControlItem value={mode}>{label}</SegmentedControlItem>
    </KeyTip>
  );
};

/**
 * The ways to look at the family, one press apart. On a phone the lens in
 * effect names a menu of all of them. The list, the map and the time have
 * nothing to edit: going there from the tree's edit mode stores what was
 * added, as every way on does (D-130).
 */
export const LensSwitch = () => {
  const { t } = useTranslation("shell");
  const route = useRoute();
  const mode = useLens();
  const rootId = useTreeRootId();
  const mobile = useIsMobile();

  const choose = (next: unknown) => {
    if (isLens(next) && next !== mode && route.view === "family") {
      navigate(throughLens(route, next, rootId));
    }
  };
  const keys = LENSES.map((option) => (
    <LensKey choose={choose} key={option} mode={option} />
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
              {LENSES.map((option) => (
                <MenuRadioItem closeOnSelect key={option} value={option}>
                  <MenuItemIndicator />
                  <span className="flex-1">{t(`tree.modes.${option}`)}</span>
                  <Keys
                    className="text-muted-foreground ms-4"
                    command={LENS_COMMAND[option]}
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
        {LENSES.map((option) => (
          <LensItem key={option} mode={option} />
        ))}
      </SegmentedControl>
    </>
  );
};
