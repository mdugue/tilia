import { Button } from "@ui-sdk/react/button";
import { Field, FieldLabel } from "@ui-sdk/react/field";
import {
  NumberInput,
  NumberInputControl,
  NumberInputDecrement,
  NumberInputGroup,
  NumberInputIncrement,
} from "@ui-sdk/react/number-input";
import {
  Popover,
  PopoverContent,
  PopoverDescription,
  PopoverTitle,
  PopoverTrigger,
} from "@ui-sdk/react/popover";
import {
  SegmentedControl,
  SegmentedControlIndicator,
  SegmentedControlItem,
} from "@ui-sdk/react/segmented-control";
import { Switch, SwitchThumb } from "@ui-sdk/react/switch";
import { SlidersHorizontalIcon } from "lucide-react";

import { useTranslation } from "../../i18n";
import { GROUP_MODES, THRESHOLD_BOUNDS, THRESHOLD_KEYS } from "./logic";
import type { GroupMode, ThresholdKey } from "./logic";
import { resetThresholds, setThreshold, useSanityStore } from "./store";

const isGroupMode = (value: unknown): value is GroupMode =>
  GROUP_MODES.some((mode) => mode === value);

const GroupSwitch = () => {
  const { t } = useTranslation("sanity");
  const groupMode = useSanityStore((state) => state.groupMode);
  return (
    <Field>
      <FieldLabel>{t("group.label")}</FieldLabel>
      <SegmentedControl
        aria-label={t("group.label")}
        onValueChange={(next: string | null) => {
          if (isGroupMode(next)) {
            useSanityStore.setState({ groupMode: next });
          }
        }}
        value={groupMode}
      >
        <SegmentedControlIndicator />
        {GROUP_MODES.map((mode) => (
          <SegmentedControlItem className="flex-1" key={mode} value={mode}>
            {t(`group.${mode}`)}
          </SegmentedControlItem>
        ))}
      </SegmentedControl>
    </Field>
  );
};

const ThresholdField = ({ name }: { name: ThresholdKey }) => {
  const { t } = useTranslation("sanity");
  const value = useSanityStore((state) => state.thresholds[name]);
  const { min, max } = THRESHOLD_BOUNDS[name];
  return (
    <Field>
      <FieldLabel>{t(`options.${name}`)}</FieldLabel>
      <NumberInput
        max={max}
        min={min}
        onValueChange={(next: number | null) => {
          if (next !== null) {
            setThreshold(name, next);
          }
        }}
        value={value}
      >
        <NumberInputGroup>
          <NumberInputDecrement aria-label={t("options.decrease")} />
          <NumberInputControl />
          <NumberInputIncrement aria-label={t("options.increase")} />
        </NumberInputGroup>
      </NumberInput>
    </Field>
  );
};

interface OptionSwitchProps {
  label: string;
  checked: boolean;
  onChange: (checked: boolean) => void;
}

const OptionSwitch = ({ label, checked, onChange }: OptionSwitchProps) => (
  <label className="flex items-center justify-between gap-3 text-sm">
    {label}
    <Switch
      checked={checked}
      onCheckedChange={(next: boolean) => {
        onChange(next);
      }}
    >
      <SwitchThumb />
    </Switch>
  </label>
);

interface OptionsPopoverProps {
  showIgnored: boolean;
  onShowIgnoredChange: (show: boolean) => void;
  ignoredCount: number;
}

/**
 * How the hints are grouped, and what the check covers: the two checks that can dwarf everything else
 * ("missing sources", "possible duplicates"), hidden hints and the
 * thresholds. Changes re-run the checks at once.
 */
export const OptionsPopover = ({
  showIgnored,
  onShowIgnoredChange,
  ignoredCount,
}: OptionsPopoverProps) => {
  const { t } = useTranslation("sanity");
  const sources = useSanityStore((state) => state.includeMissingSources);
  const duplicates = useSanityStore((state) => state.includeDuplicates);
  return (
    <Popover>
      <PopoverTrigger
        aria-label={t("options.title")}
        className="w-auto shrink-0 gap-1.5 px-2.5"
      >
        <SlidersHorizontalIcon aria-hidden="true" />
        <span className="max-md:sr-only">{t("options.button")}</span>
      </PopoverTrigger>
      <PopoverContent className="urahn-scroll max-h-[70dvh] w-72">
        <PopoverTitle>{t("options.title")}</PopoverTitle>
        <GroupSwitch />
        <div className="flex flex-col gap-2.5">
          <OptionSwitch
            checked={sources}
            label={t("filter.missingSources")}
            onChange={(checked) => {
              useSanityStore.setState({ includeMissingSources: checked });
            }}
          />
          <OptionSwitch
            checked={duplicates}
            label={t("filter.duplicates")}
            onChange={(checked) => {
              useSanityStore.setState({ includeDuplicates: checked });
            }}
          />
          <OptionSwitch
            checked={showIgnored}
            label={t("filter.showIgnored", { count: ignoredCount })}
            onChange={onShowIgnoredChange}
          />
        </div>
        <p className="text-muted-foreground text-xs font-medium tracking-wide uppercase">
          {t("options.thresholds")}
        </p>
        <PopoverDescription>{t("options.hint")}</PopoverDescription>
        <div className="flex flex-col gap-3">
          {THRESHOLD_KEYS.map((name) => (
            <ThresholdField key={name} name={name} />
          ))}
        </div>
        <Button
          onClick={() => {
            resetThresholds();
          }}
        >
          {t("options.reset")}
        </Button>
      </PopoverContent>
    </Popover>
  );
};
