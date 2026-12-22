import { Checkbox, CheckboxIndicator } from "@ui-sdk/react/checkbox";
import type { ReactNode } from "react";

/** A choice of a dialog that is on or off, with what it means under it. */
export const Option = ({
  checked,
  disabled = false,
  hint,
  children,
  onChange,
}: {
  checked: boolean;
  disabled?: boolean;
  hint?: string;
  children: ReactNode;
  onChange: (checked: boolean) => void;
}) => (
  <label className={`flex items-start gap-2 ${disabled ? "opacity-50" : ""}`}>
    <Checkbox
      checked={checked}
      className="mt-0.5"
      disabled={disabled}
      onCheckedChange={(next: boolean | "indeterminate") => {
        onChange(next === true);
      }}
    >
      <CheckboxIndicator />
    </Checkbox>
    <span className="flex min-w-0 flex-col">
      {children}
      {hint ? (
        <span className="text-muted-foreground text-xs text-pretty">
          {hint}
        </span>
      ) : null}
    </span>
  </label>
);
