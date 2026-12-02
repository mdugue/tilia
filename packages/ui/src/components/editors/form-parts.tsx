import { Button } from "@ui-sdk/react/button";
import { DialogClose } from "@ui-sdk/react/dialog";
import { Field, FieldDescription, FieldLabel } from "@ui-sdk/react/field";
import { Input } from "@ui-sdk/react/input";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@ui-sdk/react/select";
import { Textarea } from "@ui-sdk/react/textarea";
import { Trash2Icon } from "lucide-react";
import type { ReactNode } from "react";

import { useTranslation } from "../../i18n";

interface TextFieldProps {
  label: string;
  value: string;
  onChange: (value: string) => void;
  description?: ReactNode;
  placeholder?: string;
  autoFocus?: boolean;
  className?: string;
  type?: "text" | "url";
}

export const TextField = ({
  label,
  value,
  onChange,
  description,
  placeholder,
  autoFocus,
  className,
  type = "text",
}: TextFieldProps) => (
  <Field className={className}>
    <FieldLabel>{label}</FieldLabel>
    <Input
      autoComplete="off"
      autoFocus={autoFocus}
      className="w-full"
      onValueChange={(next: string) => {
        onChange(next);
      }}
      placeholder={placeholder}
      type={type}
      value={value}
    />
    {description ? <FieldDescription>{description}</FieldDescription> : null}
  </Field>
);

interface TextAreaFieldProps {
  label: string;
  value: string;
  onChange: (value: string) => void;
  rows?: number;
  placeholder?: string;
  className?: string;
}

export const TextAreaField = ({
  label,
  value,
  onChange,
  rows = 3,
  placeholder,
  className,
}: TextAreaFieldProps) => (
  <Field className={className}>
    <FieldLabel>{label}</FieldLabel>
    <Textarea
      className="w-full"
      onValueChange={(next: string) => {
        onChange(next);
      }}
      placeholder={placeholder}
      rows={rows}
      value={value}
    />
  </Field>
);

/**
 * Keeps the label and input of a picker together: a combobox renders no
 * element of its own, so in a grid its parts would land in separate cells.
 */
export const PickerField = ({
  children,
  className = "",
}: {
  children: ReactNode;
  className?: string;
}) => (
  <div className={`flex min-w-0 flex-col gap-1.5 ${className}`}>{children}</div>
);

export interface Option<T extends string> {
  value: T;
  label: string;
}

interface OptionSelectProps<T extends string> {
  label: string;
  value: T;
  options: readonly Option<T>[];
  onChange: (value: T) => void;
  /** Label only for assistive tech; quiet trigger for dense rows. */
  compact?: boolean;
  className?: string;
}

/** A labelled select over a fixed list of typed options. */
export const OptionSelect = <T extends string>({
  label,
  value,
  options,
  onChange,
  compact = false,
  className,
}: OptionSelectProps<T>) => {
  const select = (
    <Select
      items={[...options]}
      onValueChange={(next: string | string[] | null) => {
        const match = options.find((option) => option.value === next);
        if (match) {
          onChange(match.value);
        }
      }}
      value={value}
    >
      <SelectTrigger
        aria-label={compact ? label : undefined}
        className={compact ? `min-w-0 gap-1 ${className ?? ""}` : "w-full"}
        data-variant={compact ? "ghost" : undefined}
      >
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
  if (compact) {
    return select;
  }
  return (
    <Field className={className}>
      <FieldLabel>{label}</FieldLabel>
      {select}
    </Field>
  );
};

interface DialogFooterProps {
  /** Shown on the left in edit mode. */
  onDelete?: () => void;
  deleteLabel?: string;
  /** A further rare action beside delete, e.g. "use as primary name". */
  extra?: ReactNode;
  submitLabel: string;
  canSubmit?: boolean;
}

/** Cancel / submit row of an editor dialog, with an optional delete. */
export const DialogFooter = ({
  onDelete,
  deleteLabel,
  extra,
  submitLabel,
  canSubmit = true,
}: DialogFooterProps) => {
  const { t } = useTranslation();
  return (
    <div className="flex flex-wrap items-center gap-2 pt-1">
      {onDelete ? (
        <Button data-variant="ghost" onClick={onDelete} type="button">
          <Trash2Icon aria-hidden="true" className="text-destructive" />
          <span className="text-destructive">
            {deleteLabel ?? t("actions.delete")}
          </span>
        </Button>
      ) : null}
      {extra}
      <div className="ms-auto flex gap-2">
        <DialogClose>{t("actions.cancel")}</DialogClose>
        <Button data-variant="solid" disabled={!canSubmit} type="submit">
          {submitLabel}
        </Button>
      </div>
    </div>
  );
};
