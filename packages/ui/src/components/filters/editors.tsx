import { Button } from "@ui-sdk/react/button";
import {
  Command,
  CommandEmpty,
  CommandInput,
  CommandItem,
  CommandList,
} from "@ui-sdk/react/command";
import { Input } from "@ui-sdk/react/input";
import {
  SegmentedControl,
  SegmentedControlIndicator,
  SegmentedControlItem,
} from "@ui-sdk/react/segmented-control";
import { CheckIcon, SearchIcon } from "lucide-react";
import { useCallback, useDeferredValue, useMemo, useState } from "react";
import type { KeyboardEvent } from "react";

import { useLocale, useTranslation } from "../../i18n";
import {
  facetOptions,
  rowsForField,
  searchFacet,
  toggleValue,
  upsertFilter,
} from "./model";
import type {
  FilterContext,
  FilterField,
  FlagField,
  RangeField,
  RangeOperator,
  ValuesField,
} from "./model";
import { useFilterText } from "./text";
import { YearEditor } from "./year-editor";

/** Values rendered at once; the rest is reached by typing. */
const VALUE_LIMIT = 50;
/** Command values must not be empty, the "nothing recorded" value is. */
const VALUE_PREFIX = "v:";
const NO_VALUES: readonly string[] = [];
const RANGE_OPERATORS: readonly RangeOperator[] = [
  "before",
  "after",
  "between",
];
const INTEGER = /^-?\d+$/u;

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
  const current = context.filters.find((filter) => filter.field === field.id);
  const selected = current?.kind === "values" ? current.values : NO_VALUES;
  // The order is fixed while the list is open: a value must not jump to
  // the top under the pointer just because it was ticked. Clearing the
  // search re-sorts, so what was ticked from a search shows up first.
  const [pinned, setPinned] = useState(selected);

  const labelOf = useCallback(
    (value: string) => text.value(field, value),
    [field, text]
  );
  const options = useMemo(
    () =>
      facetOptions(
        rowsForField(context, field.id),
        { ...field, valueLabel: labelOf },
        locale
      ),
    [context, field, labelOf, locale]
  );
  const result = useMemo(
    () => searchFacet(options, deferredQuery, VALUE_LIMIT, pinned, labelOf),
    [options, deferredQuery, pinned, labelOf]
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
      <CommandList className="tilia-scroll max-h-[min(18rem,45dvh)]">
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
  const current = context.filters.find((filter) => filter.field === field.id);
  const chosen = current?.kind === "flag" ? current.value : null;
  const counts = useMemo(() => {
    const rows = rowsForField(context, field.id);
    const yes = rows.filter((row) => field.test(row)).length;
    return { no: rows.length - yes, yes };
  }, [context, field]);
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

const boundText = (value: number | null): string =>
  value === null ? "" : String(value);

/**
 * The bound a text stands for. While typing, a number only applies once it
 * has `digits` digits, so "18" on the way to "1850" does not empty the list.
 */
const boundOf = (
  text: string,
  previous: number | null,
  digits: number,
  final: boolean
): number | null => {
  const trimmed = text.trim();
  if (trimmed === "") {
    return null;
  }
  if (!INTEGER.test(trimmed)) {
    return previous;
  }
  const longEnough = trimmed.replace("-", "").length >= digits;
  return final || longEnough ? Number(trimmed) : previous;
};

const isRangeOperator = (value: unknown): value is RangeOperator =>
  RANGE_OPERATORS.some((op) => op === value);

/** Before, after or between two numbers (years); applies while typing. */
export const RangeEditor = <Row,>({
  field,
  context,
  autoFocus,
  onDone,
}: EditorProps<Row, RangeField<Row>>) => {
  const { t } = useTranslation("registers");
  const current = context.filters.find((filter) => filter.field === field.id);
  const active = current?.kind === "range" ? current : null;
  const [op, setOp] = useState<RangeOperator>(active?.op ?? "before");
  const [fromText, setFromText] = useState(boundText(active?.from ?? null));
  const [toText, setToText] = useState(boundText(active?.to ?? null));
  const digits = field.digits ?? 1;

  const commit = (
    next: { op: RangeOperator; from: string; to: string },
    final: boolean
  ): void => {
    const from = boundOf(next.from, active?.from ?? null, digits, final);
    const to =
      next.op === "between"
        ? boundOf(next.to, active?.to ?? null, digits, final)
        : null;
    context.onChange((filters) =>
      upsertFilter(filters, {
        field: field.id,
        from,
        kind: "range",
        op: next.op,
        to,
      })
    );
  };

  const commitNow = (): void => {
    commit({ from: fromText, op, to: toText }, true);
  };

  return (
    <form
      className="flex flex-col gap-3 p-3"
      onSubmit={(event) => {
        event.preventDefault();
        commitNow();
        onDone();
      }}
    >
      <SegmentedControl
        aria-label={field.label}
        onValueChange={(next: string | null) => {
          if (isRangeOperator(next)) {
            setOp(next);
            commit({ from: fromText, op: next, to: toText }, true);
          }
        }}
        value={op}
      >
        <SegmentedControlIndicator />
        {RANGE_OPERATORS.map((option) => (
          <SegmentedControlItem key={option} value={option}>
            {t(`filters.op.${option}`)}
          </SegmentedControlItem>
        ))}
      </SegmentedControl>
      <div className="flex items-center gap-2">
        <Input
          aria-label={op === "between" ? t("filters.range.lower") : field.label}
          autoComplete="off"
          autoFocus={autoFocus}
          className="min-w-0 flex-1 tabular-nums"
          inputMode="numeric"
          onBlur={commitNow}
          onValueChange={(next: string) => {
            setFromText(next);
            commit({ from: next, op, to: toText }, false);
          }}
          placeholder={
            op === "between" ? t("filters.range.lower") : field.label
          }
          value={fromText}
        />
        {op === "between" ? (
          <>
            <span aria-hidden="true" className="text-muted-foreground">
              –
            </span>
            <Input
              aria-label={t("filters.range.upper")}
              autoComplete="off"
              className="min-w-0 flex-1 tabular-nums"
              inputMode="numeric"
              onBlur={commitNow}
              onValueChange={(next: string) => {
                setToText(next);
                commit({ from: fromText, op, to: next }, false);
              }}
              placeholder={t("filters.range.upper")}
              value={toText}
            />
          </>
        ) : null}
      </div>
      <Button data-variant="solid" type="submit">
        {t("filters.done")}
      </Button>
    </form>
  );
};

/** The editor that fits the kind of the field. */
export const FieldEditor = <Row,>({
  field,
  ...props
}: EditorProps<Row, FilterField<Row>>) => {
  if (field.kind === "range" && field.scale === "year") {
    return <YearEditor field={field} {...props} />;
  }
  if (field.kind === "range") {
    return <RangeEditor field={field} {...props} />;
  }
  if (field.kind === "flag") {
    return <FlagEditor field={field} {...props} />;
  }
  return <ValuesEditor field={field} {...props} />;
};
