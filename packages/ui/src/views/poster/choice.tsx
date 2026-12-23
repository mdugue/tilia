import {
  SegmentedControl,
  SegmentedControlIndicator,
  SegmentedControlItem,
} from "@ui-sdk/react/segmented-control";
import type { ReactNode } from "react";

/** This many words side by side fit a panel in every language only closer together. */
const MANY = 4;

const kindOf = (stacked: boolean, count: number): string | undefined => {
  if (stacked) {
    return "stacked";
  }
  return count >= MANY ? "snug" : undefined;
};

/**
 * One of a few values as a segmented control. `stacked` sets each picture above
 * its name, for four choices in a narrow panel.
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
}: {
  label: string;
  values: readonly T[];
  value: T;
  onChange: (value: T) => void;
  nameOf: (value: T) => string;
  pictures?: Record<T, ReactNode>;
  disabled?: (value: T) => boolean;
  stacked?: boolean;
}) => (
  <SegmentedControl
    aria-label={label}
    className="w-full"
    data-kind={kindOf(stacked, values.length)}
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
