import { formatDate, parseDate, toCanonical } from "@tilia/core";
import type { HistoricalDate } from "@tilia/core";
import { Field, FieldDescription, FieldLabel } from "@ui-sdk/react/field";
import { Input } from "@ui-sdk/react/input";
import { useState } from "react";

import { useLocale, useTranslation } from "../i18n";

interface DateFieldProps {
  label?: string;
  value: HistoricalDate | null;
  onChange: (date: HistoricalDate | null) => void;
}

/**
 * Free-text historical date input. Accepts German, English and GEDCOM
 * notation and shows how the text was understood while typing.
 */
export const DateField = ({ label, value, onChange }: DateFieldProps) => {
  const { t } = useTranslation("domain");
  const locale = useLocale();
  const [text, setText] = useState(() =>
    value ? formatDate(value, locale) : ""
  );
  const [syncedValue, setSyncedValue] = useState(value);

  // Follow outside changes (e.g. the dialog was reused for another event).
  const external =
    (value ? toCanonical(value) : "") !==
    (syncedValue ? toCanonical(syncedValue) : "");
  if (external) {
    setSyncedValue(value);
    setText(value ? formatDate(value, locale) : "");
  }

  const parsed = parseDate(text, { locale });
  let hint = t("date.hint");
  if (parsed?.kind === "text") {
    hint = t("date.invalid");
  } else if (parsed) {
    hint = t("date.understood", { value: formatDate(parsed, locale) });
  }

  return (
    <Field>
      <FieldLabel>{label ?? t("date.label")}</FieldLabel>
      <Input
        autoComplete="off"
        onValueChange={(next: string) => {
          setText(next);
          const date = parseDate(next, { locale });
          setSyncedValue(date);
          onChange(date);
        }}
        spellCheck={false}
        value={text}
      />
      <FieldDescription>{hint}</FieldDescription>
    </Field>
  );
};
