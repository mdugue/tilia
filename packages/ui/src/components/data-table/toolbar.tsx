import { Field, FieldLabel } from "@ui-sdk/react/field";
import { Input } from "@ui-sdk/react/input";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectItemIndicator,
  SelectTrigger,
  SelectValue,
} from "@ui-sdk/react/select";
import { Textarea } from "@ui-sdk/react/textarea";
import { SearchIcon } from "lucide-react";
import { useRef } from "react";
import type { KeyboardEvent } from "react";

import { useCommand } from "../../keys/commands";
import { Keys } from "../../keys/keys";
import { focusList, focusSearch, useSearchTarget } from "../../keys/targets";

interface SearchFieldProps {
  label: string;
  value: string;
  onChange: (value: string) => void;
  /** Enter, or Shift and Enter: to the next find, or the one before. */
  onStep?: (by: 1 | -1) => void;
  className?: string;
}

/**
 * The search of a register. `/` and Cmd/Ctrl+F bring the cursor here,
 * Arrow Down leads on into the list, Escape empties the field and then
 * goes back to the list. The label doubles as placeholder.
 */
export const SearchField = ({
  label,
  value,
  onChange,
  onStep,
  className = "min-w-40 flex-1 md:max-w-xs",
}: SearchFieldProps) => {
  const ref = useRef<HTMLInputElement>(null);
  useSearchTarget(ref);
  useCommand("list.find", () => {
    focusSearch();
  });
  const onKeyDown = (event: KeyboardEvent<HTMLInputElement>) => {
    if (event.key === "ArrowDown" && focusList()) {
      event.preventDefault();
    } else if (
      event.key === "Enter" &&
      onStep &&
      !event.nativeEvent.isComposing
    ) {
      event.preventDefault();
      onStep(event.shiftKey ? -1 : 1);
    } else if (event.key === "Escape") {
      event.preventDefault();
      if (value === "") {
        focusList();
      } else {
        onChange("");
      }
    }
  };
  return (
    <div className={`group/search relative ${className}`}>
      <SearchIcon
        aria-hidden="true"
        className="text-muted-foreground pointer-events-none absolute inset-y-0 start-2.5 my-auto size-4"
      />
      <Input
        aria-label={label}
        autoComplete="off"
        className="w-full ps-8 pe-9"
        onKeyDown={onKeyDown}
        onValueChange={(next: string) => {
          onChange(next);
        }}
        placeholder={label}
        ref={ref}
        spellCheck={false}
        type="search"
        value={value}
      />
      {/* "/" at the end of an empty field, as GitHub shows it. */}
      {value === "" ? (
        <Keys
          className="text-muted-foreground pointer-events-none absolute inset-y-0 end-2.5 my-auto group-focus-within/search:hidden"
          command="app.search"
        />
      ) : null}
    </div>
  );
};

export interface SelectOption<Value extends string> {
  value: Value;
  label: string;
}

interface OptionSelectProps<Value extends string> {
  label: string;
  value: Value;
  options: readonly SelectOption<Value>[];
  onChange: (value: Value) => void;
  className?: string;
}

const OptionSelect = <Value extends string>({
  label,
  value,
  options,
  onChange,
  className,
  named,
}: OptionSelectProps<Value> & { named: boolean }) => (
  <Select
    onValueChange={(next: string | string[] | null) => {
      const match = options.find((option) => option.value === next);
      if (match) {
        onChange(match.value);
      }
    }}
    value={value}
  >
    <SelectTrigger aria-label={named ? label : undefined} className={className}>
      <SelectValue />
    </SelectTrigger>
    <SelectContent>
      {options.map((option) => (
        <SelectItem key={option.value} value={option.value}>
          {option.label}
          <SelectItemIndicator />
        </SelectItem>
      ))}
    </SelectContent>
  </Select>
);

/** Compact filter dropdown without a visible label. */
export const FilterSelect = <Value extends string>(
  props: OptionSelectProps<Value>
) => <OptionSelect {...props} named />;

/** Labelled dropdown for forms; `className` styles the field. */
export const SelectField = <Value extends string>({
  className,
  ...props
}: OptionSelectProps<Value>) => (
  <Field className={className}>
    <FieldLabel>{props.label}</FieldLabel>
    <OptionSelect {...props} named={false} />
  </Field>
);

interface TextFieldProps {
  label: string;
  value: string;
  onChange: (value: string) => void;
  required?: boolean;
  autoFocus?: boolean;
  type?: "text" | "url" | "email" | "tel";
  className?: string;
}

export const TextField = ({
  label,
  value,
  onChange,
  required,
  autoFocus,
  type = "text",
  className,
}: TextFieldProps) => (
  <Field className={className}>
    <FieldLabel>{label}</FieldLabel>
    <Input
      autoComplete="off"
      autoFocus={autoFocus}
      onValueChange={(next: string) => {
        onChange(next);
      }}
      required={required}
      type={type}
      value={value}
    />
  </Field>
);

interface TextAreaFieldProps {
  label: string;
  value: string;
  onChange: (value: string) => void;
  className?: string;
}

export const TextAreaField = ({
  label,
  value,
  onChange,
  className,
}: TextAreaFieldProps) => (
  <Field className={className}>
    <FieldLabel>{label}</FieldLabel>
    <Textarea
      autoResize
      className="max-h-80"
      onValueChange={(next: string) => {
        onChange(next);
      }}
      value={value}
    />
  </Field>
);
