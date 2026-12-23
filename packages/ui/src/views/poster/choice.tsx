import {
  SegmentedControl,
  SegmentedControlIndicator,
  SegmentedControlItem,
} from "@ui-sdk/react/segmented-control";
import type { ReactNode } from "react";

/**
 * One of a few values as a segmented control. `stacked` sets each picture above
 * its name, for four choices in a narrow panel; `titled` shows the label over
 * it, which is read aloud either way.
 */
export const Choice = <T extends string>({
  label,
  values,
  value,
  onChange,
  nameOf,
  pictures,
  disabled,
  stacked = false,
  titled = false,
}: {
  label: string;
  values: readonly T[];
  value: T;
  onChange: (value: T) => void;
  nameOf: (value: T) => string;
  pictures?: Record<T, ReactNode>;
  disabled?: (value: T) => boolean;
  stacked?: boolean;
  titled?: boolean;
}) => {
  const control = (
    <SegmentedControl
      aria-label={label}
      className="w-full"
      data-kind={stacked ? "stacked" : "snug"}
      onValueChange={(next: unknown) => {
        const found = values.find((option) => option === next);
        if (found !== undefined) {
          onChange(found);
        }
      }}
      value={value}
    >
      <SegmentedControlIndicator />
      {values.map((option) => (
        <SegmentedControlItem
          className="flex-1"
          disabled={disabled?.(option)}
          key={option}
          value={option}
        >
          {pictures?.[option]}
          {nameOf(option)}
        </SegmentedControlItem>
      ))}
    </SegmentedControl>
  );
  if (!titled) {
    return control;
  }
  return (
    <div className="flex flex-col gap-1.5">
      <span className="text-sm font-medium">{label}</span>
      {control}
    </div>
  );
};
