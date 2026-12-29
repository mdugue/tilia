import { Field, FieldDescription, FieldLabel } from "@ui-sdk/react/field";
import { Input } from "@ui-sdk/react/input";
import {
  dayWithoutYear,
  formatDate,
  parseDate,
  toCanonical,
} from "@urahn/core";
import type { HistoricalDate, Locale } from "@urahn/core";
import { useState } from "react";

import { useLocale, useTranslation } from "../i18n";

interface DateFieldProps {
  label?: string;
  value: HistoricalDate | null;
  onChange: (date: HistoricalDate | null) => void;
  /**
   * `inline`: only the field, for a row of a record page. How the text was
   * understood shows below it while it has the focus, over what follows.
   */
  variant?: "field" | "inline";
  className?: string;
}

/** A leap year, so that 29 February can be named too. */
const ANY_YEAR = 2000;

/** "12. Mai" for the "12.5." somebody typed; `null` where it names no day. */
const dayOf = (text: string, locale: Locale): string | null => {
  const found = dayWithoutYear(text, { locale });
  return (
    found &&
    new Intl.DateTimeFormat(locale, {
      day: "numeric",
      month: "long",
      timeZone: "UTC",
    }).format(Date.UTC(ANY_YEAR, found.month - 1, found.day))
  );
};

/**
 * Free-text historical date input. Accepts German, English and GEDCOM
 * notation and shows how the text was understood while typing.
 */
export const DateField = ({
  label,
  value,
  onChange,
  variant = "field",
  className,
}: DateFieldProps) => {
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
    const day = dayOf(text, locale);
    hint = day ? t("date.withoutYear", { value: day }) : t("date.invalid");
  } else if (parsed) {
    hint = t("date.understood", { value: formatDate(parsed, locale) });
  }

  const input = (
    <Input
      aria-label={variant === "inline" ? (label ?? t("date.label")) : undefined}
      autoComplete="off"
      className={variant === "inline" ? "peer" : undefined}
      onValueChange={(next: string) => {
        setText(next);
        const date = parseDate(next, { locale });
        setSyncedValue(date);
        onChange(date);
      }}
      placeholder={
        variant === "inline" ? (label ?? t("date.label")) : undefined
      }
      spellCheck={false}
      value={text}
    />
  );
  if (variant === "inline") {
    return (
      <span className={`relative block ${className ?? ""}`}>
        {input}
        <output className="bg-elevated border-border text-muted-foreground pointer-events-none absolute start-0 top-full z-10 mt-1 hidden w-max max-w-64 rounded-md border px-2 py-1 text-xs shadow-sm peer-focus:block">
          {hint}
        </output>
      </span>
    );
  }
  return (
    <Field>
      <FieldLabel>{label ?? t("date.label")}</FieldLabel>
      {input}
      <FieldDescription>{hint}</FieldDescription>
    </Field>
  );
};
