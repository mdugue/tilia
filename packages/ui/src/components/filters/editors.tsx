import { Button } from "@ui-sdk/react/button";
import {
  Command,
  CommandEmpty,
  CommandInput,
  CommandItem,
  CommandList,
} from "@ui-sdk/react/command";
import { CheckIcon, SearchIcon } from "lucide-react";
import { useDeferredValue, useMemo, useState } from "react";
import type { KeyboardEvent } from "react";

import { useLocale, useTranslation } from "../../i18n";
import {
  facetOptions,
  filterOf,
  searchFacet,
  toggleValue,
  upsertFilter,
} from "./model";
import type {
  FilterContext,
  FilterField,
  FlagField,
  ValuesField,
} from "./model";
import { useFilterText } from "./text";
import { useRowsForField } from "./use-rows-for-field";
import { YearEditor } from "./year-editor";

/** Values rendered at once; the rest is reached by typing. */
const VALUE_LIMIT = 50;
/** Command values must not be empty, the "nothing recorded" value is. */
const VALUE_PREFIX = "v:";
const NO_VALUES: readonly string[] = [];

const CHECK_CLASS = "text-accent size-4 shrink-0";
const COUNT_CLASS = "text-muted-foreground ms-auto ps-2 text-xs tabular-nums";

interface EditorProps<Row, Field extends FilterField<Row>> {
  field: Field;
  context: FilterContext<Row>;
  /** Focus the first control on mount (after a step inside a menu). */
  autoFocus?: boolean;
  /** Backspace in the empty search box: back to the list of fields. */
  onBack?: () => void;
  /** The choice is final, the popover can close. */
  onDone: () => void;
}

/**
 * Multi-select over the values of a field: typeahead, counts, and never
 * more than `VALUE_LIMIT` rows in the DOM however many values exist.
 */
export const ValuesEditor = <Row,>({
  field,
  context,
  autoFocus,
  onBack,
}: EditorProps<Row, ValuesField<Row>>) => {
  const { t } = useTranslation("registers");
  const locale = useLocale();
  const text = useFilterText();
  const [query, setQuery] = useState("");
  const deferredQuery = useDeferredValue(query);
  const current = filterOf(context.filters, field.id);
  const selected = current?.kind === "values" ? current.values : NO_VALUES;
  // The order is fixed while the list is open: a value must not jump to
  // the top under the pointer just because it was ticked. Clearing the
  // search re-sorts, so what was ticked from a search shows up first.
  const [pinned, setPinned] = useState(selected);

  const rows = useRowsForField(context, field.id);
  // The pinned values are offered even when no row is left that has them.
  const options = useMemo(
    () =>
      facetOptions(
        rows,
        { ...field, valueLabel: (value) => text.value(field, value) },
        locale,
        pinned
      ),
    [rows, field, text, locale, pinned]
  );
  const result = useMemo(
    () => searchFacet(options, deferredQuery, VALUE_LIMIT, pinned),
    [options, deferredQuery, pinned]
  );
  const status =
    result.total > result.options.length
      ? t("filters.more", {
          shown: result.options.length,
          total: result.total,
        })
      : t("filters.valueCount", { count: result.total });

  return (
    <Command
      filter={false}
      onAction={(value: string) => {
        context.onChange((filters) =>
          toggleValue(filters, field.id, value.slice(VALUE_PREFIX.length))
        );
      }}
      onQueryChange={(next: string) => {
        setQuery(next);
        if (next === "" && query !== "") {
          setPinned(selected);
        }
      }}
      query={query}
    >
      <div>
        <SearchIcon aria-hidden="true" />
        <CommandInput
          aria-label={t("filters.searchValues", { label: field.label })}
          autoFocus={autoFocus}
          onKeyDown={(event: KeyboardEvent<HTMLInputElement>) => {
            if (event.key === "Backspace" && query === "" && onBack) {
              event.preventDefault();
              onBack();
            }
          }}
          placeholder={t("filters.searchValues", { label: field.label })}
        />
      </div>
      {result.options.length === 0 ? (
        <CommandEmpty>
          {t("filters.noValue", { query: deferredQuery.trim() })}
        </CommandEmpty>
      ) : null}
      <CommandList className="urahn-scroll max-h-[min(18rem,45dvh)]">
        {result.options.map((option) => {
          const isSelected = selected.includes(option.value);
          return (
            <CommandItem key={option.value} value={VALUE_PREFIX + option.value}>
              <CheckIcon
                aria-hidden="true"
                className={`${CHECK_CLASS} ${isSelected ? "" : "invisible"}`}
              />
              <span className="min-w-0 truncate">{option.label}</span>
              {isSelected ? (
                <span className="sr-only">{t("filters.selected")}</span>
              ) : null}
              <span className={COUNT_CLASS}>{option.count}</span>
            </CommandItem>
          );
        })}
      </CommandList>
      <div
        aria-live="polite"
        className="border-border text-muted-foreground border-t px-3 py-1.5 text-xs"
      >
        {status}
      </div>
    </Command>
  );
};

/** Yes or no, each with the number of records it would leave. */
export const FlagEditor = <Row,>({
  field,
  context,
  autoFocus,
  onDone,
}: EditorProps<Row, FlagField<Row>>) => {
  const { t } = useTranslation("registers");
  const current = filterOf(context.filters, field.id);
  const chosen = current?.kind === "flag" ? current.value : null;
  const rows = useRowsForField(context, field.id);
  const counts = useMemo(() => {
    const yes = rows.filter((row) => field.test(row)).length;
    return { no: rows.length - yes, yes };
  }, [rows, field]);
  const choices = [
    { count: counts.yes, label: t("filters.flag.yes"), value: true },
    { count: counts.no, label: t("filters.flag.no"), value: false },
  ];
  return (
    <div className="flex flex-col gap-0.5 p-1">
      {choices.map((choice) => (
        <Button
          aria-pressed={chosen === choice.value}
          autoFocus={autoFocus && choice.value}
          className="h-9 w-full justify-start border-0 px-2 font-normal"
          data-variant="ghost"
          key={choice.label}
          onClick={() => {
            context.onChange((filters) =>
              upsertFilter(filters, {
                field: field.id,
                kind: "flag",
                value: choice.value,
              })
            );
            onDone();
          }}
        >
          <CheckIcon
            aria-hidden="true"
            className={`${CHECK_CLASS} ${chosen === choice.value ? "" : "invisible"}`}
          />
          {choice.label}
          <span className={COUNT_CLASS}>{choice.count}</span>
        </Button>
      ))}
    </div>
  );
};

/** The editor that fits the kind of the field. */
export const FieldEditor = <Row,>({
  field,
  ...props
}: EditorProps<Row, FilterField<Row>>) => {
  if (field.kind === "range") {
    return <YearEditor field={field} {...props} />;
  }
  if (field.kind === "flag") {
    return <FlagEditor field={field} {...props} />;
  }
  return <ValuesEditor field={field} {...props} />;
};
