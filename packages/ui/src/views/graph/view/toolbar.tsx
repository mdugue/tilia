import { Button } from "@ui-sdk/react/button";
import {
  Popover,
  PopoverContent,
  PopoverTitle,
  PopoverTrigger,
} from "@ui-sdk/react/popover";
import { Toggle } from "@ui-sdk/react/toggle";
import {
  MinusIcon,
  PlusIcon,
  RotateCcwIcon,
  SlidersHorizontalIcon,
} from "lucide-react";

import { useTranslation } from "../../../i18n";
import { useIsMobile } from "../../../lib/use-media-query";
import type { BranchDirection } from "../model/types";
import {
  GENERATION_LIMITS,
  resetExpansion,
  setIncludePartners,
  setIncludeSiblings,
  stepGenerations,
  useGraphView,
} from "./state";

/** Phone-sized touch targets; no effect from `md` upwards. */
const TOUCH = "max-md:min-h-11 max-md:min-w-11";

const STEPPER_TEXT = {
  down: {
    fewer: "toolbar.fewerDescendants",
    label: "toolbar.descendants",
    more: "toolbar.moreDescendants",
  },
  up: {
    fewer: "toolbar.fewerAncestors",
    label: "toolbar.ancestors",
    more: "toolbar.moreAncestors",
  },
} as const;

const GenerationStepper = ({ direction }: { direction: BranchDirection }) => {
  const { t } = useTranslation("graph");
  const value = useGraphView((state) => state[direction]);
  const text = STEPPER_TEXT[direction];
  return (
    <div className="flex items-center gap-1">
      <span className="text-muted-foreground text-xs">{t(text.label)}</span>
      <Button
        aria-label={t(text.fewer)}
        className={TOUCH}
        data-variant="ghost"
        disabled={value <= GENERATION_LIMITS.min}
        focusableWhenDisabled
        onClick={() => {
          stepGenerations(direction, -1);
        }}
      >
        <MinusIcon aria-hidden="true" />
      </Button>
      <output
        aria-label={t("toolbar.generations", { count: value })}
        className="min-w-4 text-center text-sm font-medium tabular-nums"
      >
        {value}
      </output>
      <Button
        aria-label={t(text.more)}
        className={TOUCH}
        data-variant="ghost"
        disabled={value >= GENERATION_LIMITS.max}
        focusableWhenDisabled
        onClick={() => {
          stepGenerations(direction, 1);
        }}
      >
        <PlusIcon aria-hidden="true" />
      </Button>
    </div>
  );
};

const ViewOptions = () => {
  const { t } = useTranslation("graph");
  const includeSiblings = useGraphView((state) => state.includeSiblings);
  const includePartners = useGraphView((state) => state.includePartners);
  const hasExpansion = useGraphView(
    (state) => state.expanded.size > 0 || state.collapsed.size > 0
  );
  return (
    <>
      <GenerationStepper direction="up" />
      <GenerationStepper direction="down" />
      <Toggle
        className={TOUCH}
        pressed={includeSiblings}
        onPressedChange={(pressed) => {
          setIncludeSiblings(pressed);
        }}
      >
        {t("toolbar.siblings")}
      </Toggle>
      <Toggle
        className={TOUCH}
        pressed={includePartners}
        onPressedChange={(pressed) => {
          setIncludePartners(pressed);
        }}
      >
        {t("toolbar.partners")}
      </Toggle>
      <Button
        className={TOUCH}
        data-variant="ghost"
        disabled={!hasExpansion}
        focusableWhenDisabled
        onClick={() => {
          resetExpansion();
        }}
      >
        <RotateCcwIcon aria-hidden="true" />
        {t("toolbar.reset")}
      </Button>
    </>
  );
};

/**
 * What the tree shows beyond its opened and closed branches: a menu in the
 * page header, so the tree keeps the whole page.
 */
export const ViewMenu = () => {
  const { t } = useTranslation("graph");
  const mobile = useIsMobile();
  return (
    <Popover>
      <PopoverTrigger
        render={
          <Button
            aria-label={mobile ? t("toolbar.options") : undefined}
            className={
              mobile ? `${TOUCH} bg-elevated border-border border` : ""
            }
            data-variant={mobile ? undefined : "ghost"}
          >
            <SlidersHorizontalIcon aria-hidden="true" />
            {mobile ? null : t("toolbar.options")}
          </Button>
        }
      />
      <PopoverContent align="end" sideOffset={8}>
        <PopoverTitle>{t("toolbar.options")}</PopoverTitle>
        <div className="flex flex-col items-start gap-2">
          <ViewOptions />
        </div>
      </PopoverContent>
    </Popover>
  );
};
