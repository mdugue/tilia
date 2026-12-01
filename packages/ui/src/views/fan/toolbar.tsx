import {
  Select,
  SelectContent,
  SelectItem,
  SelectLabel,
  SelectTrigger,
  SelectValue,
} from "@ui-sdk/react/select";
import type { ReactNode } from "react";

import { useTranslation } from "../../i18n";
import { generationRange, useFanSettings } from "./settings";
import type { ChartMode } from "./settings";

interface Option {
  value: string;
  label: string;
}

interface OptionSelectProps {
  label: string;
  value: string;
  options: Option[];
  onChange: (value: string) => void;
}

const OptionSelect = ({
  label,
  value,
  options,
  onChange,
}: OptionSelectProps) => (
  <Select
    items={options}
    onValueChange={(next: string | string[] | null) => {
      if (typeof next === "string") {
        onChange(next);
      }
    }}
    value={value}
  >
    <SelectLabel className="sr-only">{label}</SelectLabel>
    <SelectTrigger>
      <SelectValue />
    </SelectTrigger>
    <SelectContent>
      {options.map((option) => (
        <SelectItem key={option.value} value={option.value}>
          {option.label}
        </SelectItem>
      ))}
    </SelectContent>
  </Select>
);

interface FanToolbarProps {
  mode: ChartMode;
  /** Generations in effect (stored value or device default, clamped). */
  generations: number;
  /** Extra controls at the end of the bar. */
  children?: ReactNode;
}

/** How many generations the chart shows. */
export const FanToolbar = ({
  mode,
  generations,
  children,
}: FanToolbarProps) => {
  const { t } = useTranslation("fan");
  const { min, max } = generationRange(mode);
  const generationOptions = Array.from(
    { length: max - min + 1 },
    (_unused, index) => ({
      label: t("generations.option", { count: min + index }),
      value: String(min + index),
    })
  );
  return (
    <>
      <OptionSelect
        label={t("generations.label")}
        onChange={(value) => {
          useFanSettings.setState({ generations: Number(value) });
        }}
        options={generationOptions}
        value={String(generations)}
      />
      <div className="ms-auto flex items-center gap-2">{children}</div>
    </>
  );
};
