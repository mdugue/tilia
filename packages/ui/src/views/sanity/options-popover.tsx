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

/** Thresholds of the checks; changes re-run them at once. */
export const OptionsPopover = () => {
  const { t } = useTranslation("sanity");
  return (
    <Popover>
      <PopoverTrigger>
        <SlidersHorizontalIcon aria-hidden="true" />
        {t("options.button")}
      </PopoverTrigger>
      <PopoverContent className="tilia-scroll max-h-[70dvh] w-72">
        <PopoverTitle>{t("options.title")}</PopoverTitle>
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
