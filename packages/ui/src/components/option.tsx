import { Checkbox, CheckboxIndicator } from "@ui-sdk/react/checkbox";
import { useId } from "react";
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
}) => {
  const id = useId();
  return (
    <label className={`flex items-start gap-2 ${disabled ? "opacity-50" : ""}`}>
      <Checkbox
        aria-describedby={hint ? `${id}-hint` : undefined}
        aria-labelledby={`${id}-label`}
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
        <span id={`${id}-label`}>{children}</span>
        {hint ? (
          <span
            className="text-muted-foreground text-xs text-pretty"
            id={`${id}-hint`}
          >
            {hint}
          </span>
        ) : null}
      </span>
    </label>
  );
};
