import {
  SegmentedControl,
  SegmentedControlIndicator,
  SegmentedControlItem,
} from "@ui-sdk/react/segmented-control";
import { Toggle } from "@ui-sdk/react/toggle";
import { ListTreeIcon, OrbitIcon, RainbowIcon } from "lucide-react";
import type { LucideIcon } from "lucide-react";

import { useTranslation } from "../../i18n";
import type { CommandId } from "../../keys/catalog";
import { useCommand } from "../../keys/commands";
import { KeyTip } from "../../keys/key-tip";
import {
  lastAncestorsForm,
  pictureOf,
  TREE_FORMS,
  useRoute,
} from "../../state/router";
import type { TreeForm } from "../../state/router";
import { useTreeEditing, useTreeRootId } from "../tree/root";
import { showTreeForm } from "./reach";

const FORM_COMMAND: Record<TreeForm, CommandId> = {
  all: "tree.all",
  circle: "tree.circle",
  fan: "tree.fan",
  graph: "tree.around",
  pedigree: "tree.pedigree",
};

/** The pictures that ask for a person, small. */
export const ASK_ICON: Record<"circle" | "fan" | "pedigree", LucideIcon> = {
  circle: OrbitIcon,
  fan: RainbowIcon,
  pedigree: ListTreeIcon,
};

/** The key of a form works in every lens, not only in the tree. */
const FormKey = ({ form }: { form: TreeForm }) => {
  const rootId = useTreeRootId();
  const editing = useTreeEditing();
  useCommand(
    FORM_COMMAND[form],
    () => {
      showTreeForm(form, rootId);
    },
    { when: () => !(editing && form === "all") }
  );
  return null;
};

export const TreeFormKeys = () =>
  TREE_FORMS.map((form) => <FormKey form={form} key={form} />);

/**
 * Whom the one tree shows (D-177), from all of them to the few around a
 * person. How it is drawn follows from that; only the ancestors can be
 * looked at in two ways.
 */
const REACHES = ["all", "relatives", "ancestors", "circle"] as const;
type Reach = (typeof REACHES)[number];

const REACH_OF: Record<TreeForm, Reach> = {
  all: "all",
  circle: "circle",
  fan: "ancestors",
  graph: "relatives",
  pedigree: "ancestors",
};

const formOf = (reach: Reach): TreeForm => {
  if (reach === "ancestors") {
    return lastAncestorsForm();
  }
  return reach === "relatives" ? "graph" : reach;
};

const ReachItem = ({ reach }: { reach: Reach }) => {
  const { t } = useTranslation("shell");
  const label = t(`tree.reaches.${reach}`);
  return (
    <KeyTip command={FORM_COMMAND[formOf(reach)]} label={label} side="bottom">
      <SegmentedControlItem value={reach}>{label}</SegmentedControlItem>
    </KeyTip>
  );
};

/**
 * Whom the tree shows, once somebody is chosen. While nobody is, it is
 * everybody and there is nothing to ask. The edit mode has no "everybody":
 * from afar there are no empty places.
 */
export const TreeReach = () => {
  const { t } = useTranslation("shell");
  const rootId = useTreeRootId();
  const editing = useTreeEditing();
  const picture = pictureOf(useRoute());
  const form = TREE_FORMS.find((one) => one === picture);
  if (!form || (form === "all" && rootId === null)) {
    return null;
  }
  const reaches = editing ? REACHES.filter((one) => one !== "all") : REACHES;
  return (
    <div className="flex min-w-0 basis-full items-center gap-2">
      <SegmentedControl
        aria-label={t("tree.reach")}
        className="urahn-reaches"
        onValueChange={(next: unknown) => {
          const reach = REACHES.find((one) => one === next);
          if (reach && reach !== REACH_OF[form]) {
            showTreeForm(formOf(reach), rootId);
          }
        }}
        value={REACH_OF[form]}
      >
        <SegmentedControlIndicator />
        {reaches.map((reach) => (
          <ReachItem key={reach} reach={reach} />
        ))}
      </SegmentedControl>
      {REACH_OF[form] === "ancestors" ? (
        <KeyTip
          command={FORM_COMMAND[form === "fan" ? "pedigree" : "fan"]}
          label={t("tree.asFan")}
          side="bottom"
        >
          <Toggle
            aria-label={t("tree.asFan")}
            className="urahn-appear shrink-0"
            onPressedChange={(pressed: boolean) => {
              showTreeForm(pressed ? "fan" : "pedigree", rootId);
            }}
            pressed={form === "fan"}
          >
            <RainbowIcon aria-hidden="true" />
            <span className="max-md:hidden">{t("tree.asFan")}</span>
          </Toggle>
        </KeyTip>
      ) : null}
    </div>
  );
};
