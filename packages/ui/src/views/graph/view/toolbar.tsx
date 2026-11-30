import { Button } from "@ui-sdk/react/button";
import {
  Popover,
  PopoverContent,
  PopoverTitle,
  PopoverTrigger,
} from "@ui-sdk/react/popover";
import { Toggle } from "@ui-sdk/react/toggle";
import { useReactFlow } from "@xyflow/react";
import {
  MaximizeIcon,
  MinusIcon,
  PlusIcon,
  RotateCcwIcon,
  SearchIcon,
  SlidersHorizontalIcon,
} from "lucide-react";

import { useTranslation } from "../../../i18n";
import { useLabels } from "../../../lib/labels";
import { useIsMobile } from "../../../lib/use-media-query";
import { openPalette } from "../../../state/ui";
import type { BranchDirection } from "../model/types";
import {
  GENERATION_LIMITS,
  resetExpansion,
  setIncludePartners,
  setIncludeSiblings,
  stepGenerations,
  useGraphView,
} from "./state";
import { FIT_OPTIONS, motionDuration } from "./use-viewport";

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
        onClick={resetExpansion}
      >
        <RotateCcwIcon aria-hidden="true" />
        {t("toolbar.reset")}
      </Button>
    </>
  );
};

const FocusButton = ({ focusId }: { focusId: string }) => {
  const { t } = useTranslation("graph");
  const labels = useLabels();
  return (
    <Button
      aria-label={`${t("toolbar.changeFocus")}: ${labels.person(focusId)}`}
      className={`min-w-0 ${TOUCH}`}
      onClick={() => {
        openPalette();
      }}
    >
      <SearchIcon aria-hidden="true" />
      <span className="max-w-56 truncate max-md:max-w-40">
        {labels.person(focusId)}
      </span>
    </Button>
  );
};

const FitButton = () => {
  const { t } = useTranslation("graph");
  const flow = useReactFlow();
  return (
    <Button
      aria-label={t("toolbar.fit")}
      className={TOUCH}
      data-variant="ghost"
      onClick={async () => {
        await flow.fitView({ ...FIT_OPTIONS, duration: motionDuration() });
      }}
    >
      <MaximizeIcon aria-hidden="true" />
    </Button>
  );
};

/** Desktop: everything in one row. Phone: focus, fit and an options popover. */
export const GraphToolbar = ({ focusId }: { focusId: string }) => {
  const { t } = useTranslation("graph");
  const mobile = useIsMobile();
  if (!mobile) {
    return (
      <>
        <FocusButton focusId={focusId} />
        <ViewOptions />
        <span className="flex-1" />
        <FitButton />
      </>
    );
  }
  return (
    <>
      <FocusButton focusId={focusId} />
      <span className="flex-1" />
      <FitButton />
      <Popover>
        <PopoverTrigger
          render={
            <Button aria-label={t("toolbar.options")} className={TOUCH}>
              <SlidersHorizontalIcon aria-hidden="true" />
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
    </>
  );
};
