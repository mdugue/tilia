import { Field, FieldLabel } from "@ui-sdk/react/field";
import { Input } from "@ui-sdk/react/input";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@ui-sdk/react/select";
import { Textarea } from "@ui-sdk/react/textarea";
import { SearchIcon } from "lucide-react";

interface SearchFieldProps {
  label: string;
  value: string;
  onChange: (value: string) => void;
  className?: string;
}

/** Search box for register toolbars; the label doubles as placeholder. */
export const SearchField = ({
  label,
  value,
  onChange,
  className = "min-w-40 flex-1 md:max-w-xs",
}: SearchFieldProps) => (
  <div className={`relative ${className}`}>
    <SearchIcon
      aria-hidden="true"
      className="text-muted-foreground pointer-events-none absolute inset-y-0 start-2.5 my-auto size-4"
    />
    <Input
      aria-label={label}
      autoComplete="off"
      className="w-full ps-8"
      onValueChange={(next: string) => {
        onChange(next);
      }}
      placeholder={label}
      spellCheck={false}
      type="search"
      value={value}
    />
  </div>
);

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
