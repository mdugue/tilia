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
import { Switch, SwitchThumb } from "@ui-sdk/react/switch";
import { SlidersHorizontalIcon } from "lucide-react";

import { useTranslation } from "../../i18n";
import { THRESHOLD_BOUNDS, THRESHOLD_KEYS } from "./logic";
import type { ThresholdKey } from "./logic";
import { resetThresholds, setThreshold, useSanityStore } from "./store";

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
 * What the check covers: the two checks that can dwarf everything else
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
      <PopoverTrigger>
        <SlidersHorizontalIcon aria-hidden="true" />
        {t("options.button")}
      </PopoverTrigger>
      <PopoverContent className="urahn-scroll max-h-[70dvh] w-72">
        <PopoverTitle>{t("options.title")}</PopoverTitle>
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
